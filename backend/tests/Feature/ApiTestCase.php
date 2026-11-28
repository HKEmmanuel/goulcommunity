<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\PageType;
use App\Enums\RoleKey;
use App\Models\Role;
use App\Models\User;
use App\Models\UserPageRole;
use App\Support\Ids;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Base class for API feature tests.
 *
 * Every test runs against a dedicated PostgreSQL database (see phpunit.xml) and
 * against the real permission matrix, never a stub.
 */
abstract class ApiTestCase extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        // Directory aggregations are cached: never let one test leak into another.
        \Illuminate\Support\Facades\Cache::flush();
    }

    /** Gives a user an active role on a page. */
    protected function assignPageRole(
        User $user,
        PageType $type,
        string $pageId,
        RoleKey $roleKey,
        bool $active = true,
        ?User $invitedBy = null,
    ): UserPageRole {
        $role = Role::query()->where('key', $roleKey->value)->firstOrFail();

        return UserPageRole::query()->create([
            'id' => Ids::make(),
            'userId' => $user->id,
            'roleId' => $role->id,
            'pageType' => $type,
            'institutionId' => $type === PageType::INSTITUTION ? $pageId : null,
            'clubId' => $type === PageType::CLUB ? $pageId : null,
            'invitedById' => $invitedBy?->id,
            'isActive' => $active,
            'acceptedAt' => $active ? now() : null,
        ]);
    }

    /** Grants a single extra permission to an existing assignment. */
    protected function grantExtraPermission(UserPageRole $assignment, string $permissionKey): void
    {
        $permissionId = \App\Models\Permission::query()->where('key', $permissionKey)->value('id');

        \DB::table('user_page_role_permissions')->insertOrIgnore([
            'userPageRoleId' => $assignment->id,
            'permissionId' => $permissionId,
        ]);
    }
}
