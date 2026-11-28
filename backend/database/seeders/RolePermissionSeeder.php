<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\PermissionKey;
use App\Enums\RoleKey;
use App\Models\Permission;
use App\Models\Role;
use App\Support\Ids;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Canonical permission matrix.
 *
 * Idempotent: rows are upserted by key, so existing ids — and therefore the
 * assignments imported from the legacy database — are preserved.
 */
class RolePermissionSeeder extends Seeder
{
    /** @var array<string, string> */
    private const PERMISSIONS = [
        PermissionKey::PUBLISH_POST->value => 'Publier des actualités',
        PermissionKey::SEND_ANNOUNCEMENT->value => 'Diffuser des annonces',
        PermissionKey::MANAGE_INFO->value => 'Modifier les informations de la page',
        PermissionKey::MANAGE_MEMBERS->value => 'Gérer les membres',
        PermissionKey::MANAGE_ACCESS->value => 'Gérer les accès et les rôles',
        PermissionKey::VIEW_STATS->value => 'Consulter les statistiques',
        PermissionKey::MODERATE->value => 'Modérer les publications',
        PermissionKey::MANAGE_FINANCES->value => 'Gérer les finances',
        PermissionKey::VALIDATE_AFFILIATION->value => 'Valider les demandes d\'affiliation',
    ];

    /**
     * Role definition: label, scope and baseline permissions.
     *
     * @var array<string, array{name: string, scope: string, permissions: list<string>}>
     */
    private const ROLES = [
        RoleKey::SUPER_ADMIN->value => [
            'name' => 'Administrateur général',
            'scope' => 'GLOBAL',
            'permissions' => [
                PermissionKey::PUBLISH_POST, PermissionKey::SEND_ANNOUNCEMENT, PermissionKey::MANAGE_INFO,
                PermissionKey::MANAGE_MEMBERS, PermissionKey::MANAGE_ACCESS, PermissionKey::VIEW_STATS,
                PermissionKey::MODERATE, PermissionKey::MANAGE_FINANCES, PermissionKey::VALIDATE_AFFILIATION,
            ],
        ],
        RoleKey::INSTITUTION_OWNER->value => [
            'name' => 'Responsable d\'établissement',
            'scope' => 'INSTITUTION',
            'permissions' => [
                PermissionKey::PUBLISH_POST, PermissionKey::SEND_ANNOUNCEMENT, PermissionKey::MANAGE_INFO,
                PermissionKey::MANAGE_MEMBERS, PermissionKey::MANAGE_ACCESS, PermissionKey::VIEW_STATS,
                PermissionKey::MODERATE, PermissionKey::MANAGE_FINANCES, PermissionKey::VALIDATE_AFFILIATION,
            ],
        ],
        RoleKey::INSTITUTION_MANAGER->value => [
            'name' => 'Gestionnaire d\'établissement',
            'scope' => 'INSTITUTION',
            'permissions' => [
                PermissionKey::PUBLISH_POST, PermissionKey::SEND_ANNOUNCEMENT, PermissionKey::MANAGE_INFO,
                PermissionKey::VIEW_STATS,
            ],
        ],
        RoleKey::INSTITUTION_STUDENT_AFFAIRS->value => [
            'name' => 'Chargé de la vie étudiante',
            'scope' => 'INSTITUTION',
            'permissions' => [
                PermissionKey::PUBLISH_POST, PermissionKey::SEND_ANNOUNCEMENT, PermissionKey::VIEW_STATS,
            ],
        ],
        RoleKey::INSTITUTION_COMMUNICATION->value => [
            'name' => 'Chargé de communication',
            'scope' => 'INSTITUTION',
            'permissions' => [
                PermissionKey::PUBLISH_POST, PermissionKey::SEND_ANNOUNCEMENT, PermissionKey::MANAGE_INFO,
            ],
        ],
        RoleKey::CLUB_PRESIDENT->value => [
            'name' => 'Président de club',
            'scope' => 'CLUB',
            'permissions' => [
                PermissionKey::PUBLISH_POST, PermissionKey::SEND_ANNOUNCEMENT, PermissionKey::MANAGE_INFO,
                PermissionKey::MANAGE_MEMBERS, PermissionKey::MANAGE_ACCESS, PermissionKey::VIEW_STATS,
                PermissionKey::MODERATE, PermissionKey::MANAGE_FINANCES, PermissionKey::VALIDATE_AFFILIATION,
            ],
        ],
        RoleKey::CLUB_VICE_PRESIDENT->value => [
            'name' => 'Vice-président de club',
            'scope' => 'CLUB',
            'permissions' => [
                PermissionKey::PUBLISH_POST, PermissionKey::SEND_ANNOUNCEMENT, PermissionKey::MANAGE_INFO,
                PermissionKey::MANAGE_MEMBERS, PermissionKey::VIEW_STATS,
            ],
        ],
        RoleKey::CLUB_SECRETARY->value => [
            'name' => 'Secrétaire de club',
            'scope' => 'CLUB',
            'permissions' => [
                PermissionKey::PUBLISH_POST, PermissionKey::MANAGE_MEMBERS, PermissionKey::VIEW_STATS,
            ],
        ],
        RoleKey::CLUB_TREASURER->value => [
            'name' => 'Trésorier de club',
            'scope' => 'CLUB',
            'permissions' => [
                PermissionKey::MANAGE_FINANCES, PermissionKey::VIEW_STATS,
            ],
        ],
        RoleKey::CLUB_COMMUNICATION->value => [
            'name' => 'Chargé de communication du club',
            'scope' => 'CLUB',
            'permissions' => [
                PermissionKey::PUBLISH_POST, PermissionKey::SEND_ANNOUNCEMENT, PermissionKey::MANAGE_INFO,
            ],
        ],
        RoleKey::CLUB_MODERATOR->value => [
            'name' => 'Modérateur de club',
            'scope' => 'CLUB',
            'permissions' => [
                PermissionKey::MODERATE, PermissionKey::VIEW_STATS,
            ],
        ],
        RoleKey::CLUB_MEMBER->value => [
            'name' => 'Membre de club',
            'scope' => 'CLUB',
            'permissions' => [
                PermissionKey::VIEW_STATS,
            ],
        ],
        RoleKey::CLUB_MANAGER->value => [
            'name' => 'Gestionnaire de club',
            'scope' => 'CLUB',
            'permissions' => [
                PermissionKey::PUBLISH_POST, PermissionKey::MANAGE_INFO, PermissionKey::VIEW_STATS,
            ],
        ],
    ];

    public function run(): void
    {
        $permissionIds = [];

        foreach (self::PERMISSIONS as $key => $label) {
            $permission = Permission::query()->updateOrCreate(
                ['key' => $key],
                ['name' => $label, 'id' => Permission::query()->where('key', $key)->value('id') ?? Ids::make()]
            );

            $permissionIds[$key] = $permission->id;
        }

        foreach (self::ROLES as $key => $definition) {
            $role = Role::query()->updateOrCreate(
                ['key' => $key],
                [
                    'id' => Role::query()->where('key', $key)->value('id') ?? Ids::make(),
                    'name' => $definition['name'],
                    'scope' => $definition['scope'],
                    'description' => null,
                ]
            );

            // Rewrite the baseline so the matrix stays the single source of truth.
            DB::table('role_permissions')->where('roleId', $role->id)->delete();

            $rows = array_map(
                fn (PermissionKey $permission) => [
                    'roleId' => $role->id,
                    'permissionId' => $permissionIds[$permission->value],
                ],
                $definition['permissions']
            );

            DB::table('role_permissions')->insert($rows);
        }

        $this->command?->info(sprintf(
            'RBAC synchronisé : %d permissions, %d rôles.',
            count(self::PERMISSIONS),
            count(self::ROLES)
        ));
    }
}
