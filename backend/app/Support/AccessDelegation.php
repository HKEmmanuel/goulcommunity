<?php

declare(strict_types=1);

namespace App\Support;

use App\Enums\PageType;
use App\Enums\RoleKey;
use App\Models\Role;
use App\Models\User;
use App\Models\UserPageRole;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Collection;

/**
 * Delegation rules.
 *
 * A manager may only hand out authority they already hold themselves. This is
 * what makes self-elevation impossible: to grant MANAGE_ACCESS, the actor must
 * already have MANAGE_ACCESS; to grant a role, every permission of that role
 * must be part of the actor's own permission set on that same page.
 */
final class AccessDelegation
{
    public function __construct(private readonly PageAccess $access) {}

    public static function scopeFor(PageType $type): string
    {
        return $type === PageType::INSTITUTION ? 'INSTITUTION' : 'CLUB';
    }

    /** The role key that owns a page (cannot be revoked from its last holder). */
    public static function ownerRoleKey(PageType $type): RoleKey
    {
        return $type === PageType::INSTITUTION ? RoleKey::INSTITUTION_OWNER : RoleKey::CLUB_PRESIDENT;
    }

    /**
     * Roles the actor is allowed to grant on this page.
     *
     * @return Collection<int, Role>
     */
    public function assignableRoles(User $actor, PageType $type, string $pageId): Collection
    {
        $scoped = Role::query()
            ->where('scope', self::scopeFor($type))
            ->with('permissions')
            ->orderBy('name')
            ->get();

        if ($actor->isSuperAdmin()) {
            return $scoped;
        }

        $own = $this->access->permissionsOf($actor, $type, $pageId);

        return $scoped->filter(function (Role $role) use ($own) {
            $required = $role->permissions->map(fn ($p) => $p->key->value)->all();

            return $required !== [] && array_diff($required, $own) === [];
        })->values();
    }

    /**
     * @throws AuthorizationException
     */
    public function assertCanGrant(User $actor, PageType $type, string $pageId, Role $role): void
    {
        if ($actor->isSuperAdmin()) {
            if ($role->scope !== self::scopeFor($type)) {
                throw new AuthorizationException('Ce rôle ne correspond pas au type de page.');
            }

            return;
        }

        $this->access->authorize($actor, $type, $pageId, \App\Enums\PermissionKey::MANAGE_ACCESS);

        $allowed = $this->assignableRoles($actor, $type, $pageId)->contains('id', $role->id);

        if (! $allowed) {
            throw new AuthorizationException(
                'Vous ne pouvez pas attribuer un rôle dont les permissions dépassent les vôtres.'
            );
        }
    }

    /**
     * @throws AuthorizationException
     */
    public function assertCanRevoke(User $actor, PageType $type, string $pageId, UserPageRole $assignment): void
    {
        if ($actor->id === $assignment->userId) {
            throw new AuthorizationException('Vous ne pouvez pas modifier vos propres droits.');
        }

        if ($actor->isSuperAdmin()) {
            return;
        }

        $this->access->authorize($actor, $type, $pageId, \App\Enums\PermissionKey::MANAGE_ACCESS);

        $role = $assignment->role;

        // Cannot revoke a role that carries permissions the actor does not hold.
        $own = $this->access->permissionsOf($actor, $type, $pageId);
        $required = $role->permissions->map(fn ($p) => $p->key->value)->all();

        if (array_diff($required, $own) !== []) {
            throw new AuthorizationException(
                'Vous ne pouvez pas révoquer un rôle de niveau supérieur au vôtre.'
            );
        }
    }

    /**
     * A page must always keep at least one active owner.
     *
     * @throws AuthorizationException
     */
    public function assertOwnerRemains(PageType $type, string $pageId, UserPageRole $beingRemoved): void
    {
        if ($beingRemoved->role->key !== self::ownerRoleKey($type)) {
            return;
        }

        $remainingOwners = UserPageRole::query()
            ->active()
            ->forPage($type, $pageId)
            ->where('id', '!=', $beingRemoved->id)
            ->whereHas('role', fn ($q) => $q->where('key', self::ownerRoleKey($type)->value))
            ->count();

        if ($remainingOwners === 0) {
            throw new AuthorizationException(
                'Impossible de retirer le dernier responsable actif de cette page.'
            );
        }
    }
}
