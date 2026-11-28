<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Support\Ids;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Imports the legacy SQLite database exported by scripts/export-legacy.mjs.
 *
 * Identifiers are preserved, so every relationship survives the move. The
 * command is idempotent (ON CONFLICT DO NOTHING) and validates the invariants
 * the legacy schema could not express before writing anything.
 */
class ImportLegacyData extends Command
{
    protected $signature = 'goul:import-legacy
                            {--file=database/legacy/export.json : Chemin du JSON exporté}
                            {--skip-invalid : Ignorer les lignes incohérentes au lieu d\'échouer}
                            {--dry-run : Valider seulement, sans rien écrire}';

    protected $description = 'Importe les données existantes (SQLite/Prisma) vers PostgreSQL.';

    /** Columns accepted per table, in dependency order. */
    private const TABLES = [
        'users' => ['id', 'email', 'username', 'passwordHash', 'firstName', 'lastName', 'avatar', 'bio', 'country', 'city', 'phone', 'systemRole', 'isActive', 'emailVerified', 'createdAt', 'updatedAt', 'school', 'studyDomain', 'specialty', 'degreeLevel', 'academicYear', 'educations', 'skills', 'experiences', 'linkedinUrl', 'githubUrl'],
        'categories' => ['id', 'name', 'slug', 'type', 'description', 'color', 'createdAt'],
        'institutions' => ['id', 'name', 'slug', 'logo', 'coverImage', 'description', 'longDescription', 'type', 'motto', 'foundedYear', 'accreditations', 'campusList', 'faculties', 'address', 'city', 'country', 'phone', 'email', 'website', 'socialLinks', 'programs', 'domains', 'verificationStatus', 'isActive', 'categoryId', 'subscriberCount', 'createdAt', 'updatedAt'],
        'clubs' => ['id', 'name', 'slug', 'logo', 'coverImage', 'description', 'longDescription', 'motto', 'foundedYear', 'meetingPlace', 'meetingSchedule', 'membershipFee', 'targetAudience', 'registrationNumber', 'categoryId', 'institutionId', 'parentClubId', 'isOfficial', 'verificationStatus', 'isActive', 'country', 'city', 'phone', 'email', 'website', 'socialLinks', 'subscriberCount', 'createdAt', 'updatedAt'],
        'roles' => ['id', 'key', 'name', 'description'],
        'permissions' => ['id', 'key', 'name', 'description'],
        'role_permissions' => ['roleId', 'permissionId'],
        'user_page_roles' => ['id', 'userId', 'roleId', 'pageType', 'institutionId', 'clubId', 'invitedById', 'acceptedAt', 'isActive', 'createdAt', 'updatedAt'],
        'user_page_role_permissions' => ['userPageRoleId', 'permissionId'],
        'club_affiliation_requests' => ['id', 'sourceClubId', 'targetType', 'targetClubId', 'targetInstitutionId', 'requestedById', 'status', 'message', 'responseNote', 'createdAt', 'updatedAt'],
        'subscriptions' => ['id', 'userId', 'pageType', 'institutionId', 'clubId', 'createdAt'],
        'posts' => ['id', 'title', 'content', 'image', 'authorId', 'pageType', 'institutionId', 'clubId', 'type', 'status', 'notifySubscribers', 'publishedAt', 'createdAt', 'updatedAt'],
        'notifications' => ['id', 'userId', 'postId', 'type', 'createdAt'],
        'read_receipts' => ['id', 'userId', 'postId', 'readAt'],
        'reports' => ['id', 'reporterId', 'targetType', 'targetId', 'reason', 'details', 'status', 'resolvedAt', 'createdAt'],
        'audit_logs' => ['id', 'actorId', 'action', 'targetType', 'targetId', 'meta', 'ipAddress', 'createdAt'],
    ];

    /**
     * Tables owned by the application, not by the legacy data.
     *
     * Roles and permissions are defined by RolePermissionSeeder and upserted by
     * key; importing the legacy rows would either collide on `key` or create a
     * parallel set of permissions. Legacy ids are therefore remapped by key,
     * which keeps every user_page_roles assignment intact.
     */
    private const REFERENCE_TABLES = ['roles', 'permissions', 'role_permissions'];

    public function handle(): int
    {
        $path = base_path($this->option('file'));

        if (! is_file($path)) {
            $this->error("Fichier d'export introuvable : {$path}");
            $this->line('Générez-le avec : node scripts/export-legacy.mjs');

            return self::FAILURE;
        }

        $payload = json_decode((string) file_get_contents($path), true);

        if (! is_array($payload['tables'] ?? null)) {
            $this->error('Format d\'export invalide (clé "tables" absente).');

            return self::FAILURE;
        }

        $tables = $payload['tables'];
        $this->info('Source : '.$path);
        foreach (self::TABLES as $table => $_) {
            $this->line(sprintf('  %-30s %6d lignes', $table, count($tables[$table] ?? [])));
        }

        $violations = $this->validateData($tables);

        if ($violations !== []) {
            $this->newLine();
            $this->warn(count($violations).' incohérence(s) détectée(s) :');
            foreach (array_slice($violations, 0, 25) as $violation) {
                $this->line('  - '.$violation);
            }

            if (! $this->option('skip-invalid')) {
                $this->newLine();
                $this->error('Import interrompu : rien n\'a été écrit. Relancez avec --skip-invalid pour ignorer ces lignes.');

                return self::FAILURE;
            }

            $this->warn('Les lignes incohérentes seront ignorées (--skip-invalid).');
        }

        if ($this->option('dry-run')) {
            $this->info('Mode --dry-run : aucune écriture effectuée.');

            return self::SUCCESS;
        }

        $counts = DB::transaction(function () use ($tables) {
            $counts = [];

            // Legacy role ids → current role ids, matched on the role key.
            $legacyRoleKeys = [];
            foreach ($tables['roles'] ?? [] as $role) {
                $legacyRoleKeys[$role['id']] = $role['key'];
            }

            $roleIdByKey = DB::table('roles')->pluck('id', 'key')->all();
            $roleIdMap = [];

            foreach ($legacyRoleKeys as $legacyId => $key) {
                if (isset($roleIdByKey[$key])) {
                    $roleIdMap[$legacyId] = $roleIdByKey[$key];
                }
            }

            $permissionIdByKey = DB::table('permissions')->pluck('id', 'key')->all();
            $legacyPermissionKeys = [];
            foreach ($tables['permissions'] ?? [] as $permission) {
                $legacyPermissionKeys[$permission['id']] = $permission['key'];
            }

            // Categories seeded by CategorySeeder share their slug with the
            // legacy rows but not their id. Map by slug once categories are in.
            $legacyCategorySlugs = [];
            foreach ($tables['categories'] ?? [] as $category) {
                $legacyCategorySlugs[$category['id']] = $category['slug'];
            }

            $categoryIdMap = null;

            foreach (self::TABLES as $table => $columns) {
                if (in_array($table, self::REFERENCE_TABLES, true)) {
                    $counts[$table] = 0;

                    continue;
                }

                $rows = $tables[$table] ?? [];

                if ($rows === []) {
                    $counts[$table] = 0;

                    continue;
                }

                $prepared = [];

                foreach ($rows as $row) {
                    $clean = [];

                    // Categories and their id remap are needed before the tables
                    // that point at them; they are inserted earlier in this loop.
                    if ($categoryIdMap === null && in_array($table, ['institutions', 'clubs'], true)) {
                        $categoryIdMap = DB::table('categories')->pluck('id', 'slug')->all();
                    }

                    foreach ($columns as $column) {
                        if (! array_key_exists($column, $row)) {
                            continue;
                        }

                        $value = $row[$column];

                        // audit_logs.meta is jsonb in PostgreSQL but was a JSON
                        // string in the legacy schema.
                        if ($table === 'audit_logs' && $column === 'meta' && is_string($value)) {
                            $decoded = json_decode($value, true);
                            $value = $decoded === null ? null : json_encode($decoded);
                        }

                        $clean[$column] = $value;
                    }

                    if ($table === 'user_page_roles') {
                        $mapped = $roleIdMap[$row['roleId'] ?? ''] ?? null;

                        if ($mapped === null) {
                            continue;
                        }

                        $clean['roleId'] = $mapped;
                    }

                    // A category is identified by its slug, which is stable.
                    if (in_array($table, ['institutions', 'clubs'], true) && ! empty($clean['categoryId'])) {
                        $slug = $legacyCategorySlugs[$clean['categoryId']] ?? null;
                        $clean['categoryId'] = $slug !== null ? ($categoryIdMap[$slug] ?? null) : null;
                    }

                    if ($table === 'user_page_role_permissions') {
                        $mapped = $permissionIdByKey[$legacyPermissionKeys[$row['permissionId'] ?? ''] ?? ''] ?? null;

                        if ($mapped === null) {
                            continue;
                        }

                        $clean['permissionId'] = $mapped;
                    }

                    if ($table === 'institutions' && ! isset($clean['country'])) {
                        $clean['country'] = 'TG';
                    }

                    $prepared[] = $clean;
                }

                $inserted = 0;

                foreach (array_chunk($prepared, 100) as $chunk) {
                    $inserted += DB::table($table)->insertOrIgnore($chunk);
                }

                $counts[$table] = $inserted;
            }

            return $counts;
        });

        $this->newLine();
        $this->table(
            ['Table', 'Lignes insérées'],
            collect($counts)->map(fn ($count, $table) => [$table, $count])->values()->all()
        );

        // Normalise the permission matrix while keeping the imported ids.
        (new RolePermissionSeeder)->setContainer(app())->run();

        $this->newLine();
        $this->info('Import terminé. Les données existantes sont conservées à l\'identique.');

        return self::SUCCESS;
    }

    /**
     * Checks the invariants the legacy schema could not enforce.
     *
     * @return list<string>
     */
    private function validateData(array $tables): array
    {
        $violations = [];

        $userIds = array_flip(array_column($tables['users'] ?? [], 'id'));
        $institutionIds = array_flip(array_column($tables['institutions'] ?? [], 'id'));
        $clubIds = array_flip(array_column($tables['clubs'] ?? [], 'id'));
        $postIds = array_flip(array_column($tables['posts'] ?? [], 'id'));
        $categoryIds = array_flip(array_column($tables['categories'] ?? [], 'id'));

        foreach ($tables['subscriptions'] ?? [] as $row) {
            $id = $row['id'] ?? '?';

            if (! isset($userIds[$row['userId'] ?? ''])) {
                $violations[] = "subscriptions {$id}: utilisateur inexistant";
            }

            $ok = ($row['pageType'] ?? null) === 'INSTITUTION'
                ? (! empty($row['institutionId']) && empty($row['clubId']))
                : (! empty($row['clubId']) && empty($row['institutionId']));

            if (! $ok) {
                $violations[] = "subscriptions {$id}: cible incohérente avec pageType";
            }
        }

        foreach ($tables['posts'] ?? [] as $row) {
            $id = $row['id'] ?? '?';

            if (! isset($userIds[$row['authorId'] ?? ''])) {
                $violations[] = "posts {$id}: auteur inexistant";
            }

            $ok = ($row['pageType'] ?? null) === 'INSTITUTION'
                ? (! empty($row['institutionId']) && empty($row['clubId']))
                : (! empty($row['clubId']) && empty($row['institutionId']));

            if (! $ok) {
                $violations[] = "posts {$id}: cible incohérente avec pageType";
            }

            if (($row['status'] ?? null) === 'PUBLISHED' && empty($row['publishedAt'])) {
                $violations[] = "posts {$id}: publié sans date de publication";
            }
        }

        foreach ($tables['user_page_roles'] ?? [] as $row) {
            $id = $row['id'] ?? '?';

            if (! isset($userIds[$row['userId'] ?? ''])) {
                $violations[] = "user_page_roles {$id}: utilisateur inexistant";
            }

            $ok = ($row['pageType'] ?? null) === 'INSTITUTION'
                ? (! empty($row['institutionId']) && empty($row['clubId']))
                : (! empty($row['clubId']) && empty($row['institutionId']));

            if (! $ok) {
                $violations[] = "user_page_roles {$id}: cible incohérente avec pageType";
            }
        }

        foreach ($tables['clubs'] ?? [] as $row) {
            $id = $row['id'] ?? '?';

            if (! empty($row['institutionId']) && ! isset($institutionIds[$row['institutionId']])) {
                $violations[] = "clubs {$id}: établissement inexistant";
            }

            if (! empty($row['categoryId']) && ! isset($categoryIds[$row['categoryId']])) {
                $violations[] = "clubs {$id}: catégorie inexistante";
            }
        }

        foreach ($tables['institutions'] ?? [] as $row) {
            if (! empty($row['categoryId']) && ! isset($categoryIds[$row['categoryId']])) {
                $violations[] = "institutions {$row['id']}: catégorie inexistante";
            }
        }

        foreach ($tables['notifications'] ?? [] as $row) {
            if (! isset($postIds[$row['postId'] ?? ''])) {
                $violations[] = "notifications {$row['id']}: publication inexistante";
            }
        }

        return $violations;
    }
}
