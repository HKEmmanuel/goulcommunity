<?php

declare(strict_types=1);

namespace App\Support;

use App\Enums\PageType;
use App\Enums\PermissionKey;
use App\Models\Club;
use App\Models\Institution;
use App\Models\User;
use App\Models\UserPageRole;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Collection;

/**
 * Server-side authority resolution.
 *
 * Every permission check in the application goes through this class. The rules
 * it enforces:
 *
 *  - a SUPER_ADMIN may do anything (platform administration);
 *  - a MODERATOR may moderate publications but not administer pages;
 *  - otherwise authority comes exclusively from an *active* UserPageRole on the
 *    exact page being touched. Authority on an institution never extends to its
 *    clubs, and authority on a club never extends to its parent institution;
 *  - several roles on the same page are additive.
 */
final class PageAccess
{
    /** Cache of resolved permissions per request, keyed by user+page. */
    private array $cache = [];

    public function resolvePage(PageType|string $type, string $idOrSlug): Institution|Club|null
    {
        $type = $type instanceof PageType ? $type : PageType::from($type);

        return $type === PageType::INSTITUTION
            ? Institution::query()->where(fn ($q) => $q->where('id', $idOrSlug)->orWhere('slug', $idOrSlug))->first()
            : Club::query()->where(fn ($q) => $q->where('id', $idOrSlug)->orWhere('slug', $idOrSlug))->first();
    }

    public function findPageOrFail(PageType|string $type, string $idOrSlug): Institution|Club
    {
        $page = $this->resolvePage($type, $idOrSlug);

        if (! $page) {
            abort(404, 'Page introuvable.');
        }

        return $page;
    }

    /**
     * Active role assignments of a user on one page.
     *
     * @return Collection<int, UserPageRole>
     */
    public function rolesOn(User $user, PageType $type, string $pageId): Collection
    {
        $key = $user->id.'|'.$type->value.'|'.$pageId;

        if (! isset($this->cache[$key])) {
            $this->cache[$key] = UserPageRole::query()
                ->active()
                ->forPage($type, $pageId)
                ->where('userId', $user->id)
                ->with(['role.permissions', 'extraPerms.permission'])
                ->get();
        }

        return $this->cache[$key];
    }

    /**
     * Every permission key the user holds on this page.
     *
     * @return list<string>
     */
    public function permissionsOf(User $user, PageType $type, string $pageId): array
    {
        $keys = [];

        foreach ($this->rolesOn($user, $type, $pageId) as $assignment) {
            foreach ($assignment->role->permissions as $permission) {
                $keys[] = $permission->key->value;
            }

            foreach ($assignment->extraPerms as $extra) {
                $keys[] = $extra->permission->key->value;
            }
        }

        return array_values(array_unique($keys));
    }

    public function can(User $user, PageType|string $type, string $pageId, PermissionKey|string $permission): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Platform moderators keep moderation powers on any page, but never the
        // administrative ones (MANAGE_ACCESS, MANAGE_INFO, MANAGE_FINANCES …).
        $key = $permission instanceof PermissionKey ? $permission : PermissionKey::from($permission);

        if ($user->isModerator() && in_array($key, [PermissionKey::MODERATE, PermissionKey::VIEW_STATS], true)) {
            return true;
        }

        $type = $type instanceof PageType ? $type : PageType::from($type);

        return in_array($key->value, $this->permissionsOf($user, $type, $pageId), true);
    }

    /**
     * @throws AuthorizationException
     */
    public function authorize(User $user, PageType|string $type, string $pageId, PermissionKey|string $permission): void
    {
        if (! $this->can($user, $type, $pageId, $permission)) {
            throw new AuthorizationException('Vous n\'avez pas la permission requise pour cette action.');
        }
    }

    /**
     * Pages the user currently administers, used by the dashboards.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function managedPages(User $user): Collection
    {
        return UserPageRole::query()
            ->active()
            ->where('userId', $user->id)
            ->with(['role'])
            ->get()
            ->map(function (UserPageRole $assignment) use ($user) {
                $pageType = $assignment->pageType;
                $page = $pageType === PageType::INSTITUTION
                    ? Institution::query()->find($assignment->institutionId)
                    : Club::query()->find($assignment->clubId);

                if (! $page) {
                    return null;
                }

                return [
                    'assignmentId' => $assignment->id,
                    'pageType' => $pageType->value,
                    'pageId' => $page->id,
                    'name' => $page->name,
                    'slug' => $page->slug,
                    'logo' => $page->logo,
                    'description' => $page->description,
                    'isOfficial' => $page instanceof Club ? (bool) $page->isOfficial : null,
                    'verificationStatus' => $page->verificationStatus->value,
                    'subscriberCount' => (int) $page->subscriberCount,
                    'postsCount' => $page->posts()->where('status', \App\Enums\PostStatus::PUBLISHED->value)->count(),
                    'roleKey' => $assignment->role->key->value,
                    'roleName' => $assignment->role->name,
                    'permissions' => $this->permissionsOf($user, $pageType, $page->id),
                ];
            })
            ->filter()
            ->values();
    }

    /** Forget the per-request cache (used after a role change). */
    public function flush(): void
    {
        $this->cache = [];
    }
}
