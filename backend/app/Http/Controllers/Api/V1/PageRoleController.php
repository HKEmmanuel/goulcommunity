<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\PageType;
use App\Http\Controllers\Controller;
use App\Http\Resources\ApiPresenter;
use App\Models\Role;
use App\Models\User;
use App\Models\UserPageRole;
use App\Support\AccessDelegation;
use App\Support\AuditLogger;
use App\Support\Ids;
use App\Support\PageAccess;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Delegation of page access.
 *
 * Every operation is checked twice: the actor needs MANAGE_ACCESS on the page,
 * and the role being granted or revoked must not exceed the actor's own
 * authority (see AccessDelegation).
 */
class PageRoleController extends Controller
{
    public function __construct(
        private readonly PageAccess $access,
        private readonly AccessDelegation $delegation,
    ) {}

    /**
     * GET /api/v1/pages/{pageType}/{pageId}/roles
     *
     * Readable by any active member of the page's team (a manager with only
     * MANAGE_INFO or PUBLISH_POST still needs to see who works with them).
     * Granting and revoking remain restricted to MANAGE_ACCESS.
     */
    public function index(Request $request, string $pageType, string $pageId): JsonResponse
    {
        [$type, $page] = $this->resolve($pageType, $pageId);
        $user = $request->user();

        $isMember = $user->isSuperAdmin() || $this->access->rolesOn($user, $type, $page->id)->isNotEmpty();

        if (! $isMember) {
            throw new AuthorizationException('Vous n\'avez aucun accès sur cette page.');
        }

        $team = UserPageRole::query()
            ->forPage($type, $page->id)
            ->with(['user:id,firstName,lastName,email,avatar,username', 'role.permissions', 'extraPerms.permission'])
            ->orderByDesc('isActive')
            ->get();

        return response()->json([
            'team' => $team->map(fn (UserPageRole $assignment) => ApiPresenter::roleAssignment($assignment))->all(),
            'assignableRoles' => $this->delegation->assignableRoles($user, $type, $page->id)
                ->map(fn (Role $role) => [
                    'id' => $role->id,
                    'key' => $role->key->value,
                    'name' => $role->name,
                    'scope' => $role->scope,
                    'permissions' => $role->permissions->map(fn ($p) => $p->key->value)->all(),
                ])->all(),
            'permissions' => $this->access->permissionsOf($user, $type, $page->id),
            'canManageAccess' => $this->access->can($user, $type, $page->id, 'MANAGE_ACCESS'),
            'canManage' => true,
        ]);
    }

    /**
     * POST /api/v1/pages/{pageType}/{pageId}/roles  { email, roleKey }
     */
    public function store(Request $request, string $pageType, string $pageId): JsonResponse
    {
        [$type, $page] = $this->resolve($pageType, $pageId);
        $actor = $request->user();

        $data = $request->validate([
            'email' => ['required', 'string', 'email'],
            'roleKey' => ['required', 'string', 'exists:roles,key'],
        ]);

        $role = Role::query()->where('key', $data['roleKey'])->firstOrFail();

        $this->delegation->assertCanGrant($actor, $type, $page->id, $role);

        // E-mail addresses are matched case-insensitively: the legacy database
        // contains addresses entered with arbitrary capitalisation.
        $target = User::query()
            ->whereRaw('lower(email) = ?', [mb_strtolower(trim($data['email']))])
            ->first();

        if (! $target) {
            return response()->json([
                'message' => 'Aucun utilisateur trouvé avec cette adresse email.',
                'errors' => ['email' => ['Aucun utilisateur trouvé avec cette adresse email.']],
            ], 404);
        }

        if ($target->id === $actor->id) {
            return response()->json([
                'message' => 'Vous ne pouvez pas modifier vos propres droits.',
            ], 403);
        }

        $assignment = DB::transaction(function () use ($target, $role, $type, $page, $actor, $request) {
            // One role per user and per page: re-assigning replaces it.
            $assignment = UserPageRole::query()
                ->forPage($type, $page->id)
                ->where('userId', $target->id)
                ->first();

            if ($assignment) {
                $assignment->fill([
                    'roleId' => $role->id,
                    'isActive' => true,
                    'acceptedAt' => now(),
                    'invitedById' => $actor->id,
                ])->save();
            } else {
                $assignment = UserPageRole::query()->create([
                    'id' => Ids::make(),
                    'userId' => $target->id,
                    'roleId' => $role->id,
                    'pageType' => $type,
                    'institutionId' => $type === PageType::INSTITUTION ? $page->id : null,
                    'clubId' => $type === PageType::CLUB ? $page->id : null,
                    'invitedById' => $actor->id,
                    'isActive' => true,
                    'acceptedAt' => now(),
                ]);
            }

            AuditLogger::log($actor, 'ROLE_ASSIGNED', $type->value, $page->id, [
                'user' => $target->email,
                'role' => $role->key->value,
            ], $request);

            return $assignment;
        });

        $this->access->flush();

        return response()->json([
            'assignment' => ApiPresenter::roleAssignment(
                $assignment->load(['user:id,firstName,lastName,email,avatar,username', 'role.permissions'])
            ),
            'message' => 'Accès attribué avec succès',
        ]);
    }

    /**
     * DELETE /api/v1/pages/{pageType}/{pageId}/roles?userId=…
     */
    public function destroy(Request $request, string $pageType, string $pageId): JsonResponse
    {
        [$type, $page] = $this->resolve($pageType, $pageId);
        $actor = $request->user();

        $data = $request->validate([
            'userId' => ['required', 'string', 'max:64'],
        ]);

        $assignments = UserPageRole::query()
            ->forPage($type, $page->id)
            ->where('userId', $data['userId'])
            ->with(['role.permissions'])
            ->get();

        if ($assignments->isEmpty()) {
            return response()->json(['message' => 'Aucun accès à révoquer pour cet utilisateur.'], 404);
        }

        foreach ($assignments as $assignment) {
            $this->delegation->assertCanRevoke($actor, $type, $page->id, $assignment);
            $this->delegation->assertOwnerRemains($type, $page->id, $assignment);
        }

        DB::transaction(function () use ($assignments, $actor, $type, $page, $data, $request) {
            $assignments->each->delete();

            AuditLogger::log($actor, 'ROLE_REVOKED', $type->value, $page->id, [
                'userId' => $data['userId'],
            ], $request);
        });

        $this->access->flush();

        return response()->json(['success' => true, 'message' => 'Accès révoqué']);
    }

    /**
     * @return array{0: PageType, 1: \App\Models\Institution|\App\Models\Club}
     */
    private function resolve(string $pageType, string $pageId): array
    {
        $type = PageType::from(strtoupper($pageType));

        return [$type, $this->access->findPageOrFail($type, $pageId)];
    }
}
