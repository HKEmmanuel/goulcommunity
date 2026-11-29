<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\UserRole;
use App\Enums\VerificationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ApiPresenter;
use App\Models\AuditLog;
use App\Models\Club;
use App\Models\Institution;
use App\Models\Post;
use App\Models\User;
use App\Models\UserPageRole;
use App\Support\AuditLogger;
use App\Support\Ids;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

/**
 * Platform administration. Every route is restricted to SUPER_ADMIN.
 */
class AdminController extends Controller
{
    /**
     * GET /api/v1/admin/stats
     */
    public function stats(): JsonResponse
    {
        $auditLogs = AuditLog::query()
            ->with('actor:id,firstName,lastName,email')
            ->orderByDesc('createdAt')
            ->limit(10)
            ->get()
            ->map(fn (AuditLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'targetType' => $log->targetType,
                'targetId' => $log->targetId,
                'meta' => $log->meta,
                'createdAt' => $log->createdAt?->toJSON(),
                'actor' => $log->actor ? [
                    'firstName' => $log->actor->firstName,
                    'lastName' => $log->actor->lastName,
                    'email' => $log->actor->email,
                ] : null,
            ]);

        return response()->json([
            'stats' => [
                'users' => User::query()->count(),
                'institutions' => Institution::query()->count(),
                'clubs' => Club::query()->count(),
                'posts' => Post::query()->count(),
                'pendingVerifications' => Institution::query()
                    ->where('verificationStatus', VerificationStatus::CLAIMED)
                    ->count(),
            ],
            'auditLogs' => $auditLogs->all(),
        ]);
    }

    /**
     * GET /api/v1/admin/users
     */
    public function users(Request $request): JsonResponse
    {
        $perPage = min((int) $request->integer('per_page', 50), 200);

        $query = User::query();

        if ($q = trim((string) $request->query('q'))) {
            $query->where(fn ($sub) => $sub
                ->where('email', 'ilike', "%{$q}%")
                ->orWhere('username', 'ilike', "%{$q}%")
                ->orWhere('firstName', 'ilike', "%{$q}%")
                ->orWhere('lastName', 'ilike', "%{$q}%"));
        }

        if ($role = $request->query('role')) {
            $query->where('systemRole', $role);
        }

        if ($request->has('isActive')) {
            $query->where('isActive', $request->boolean('isActive'));
        }

        $total = (clone $query)->count();

        $users = $query
            ->with(['userPageRoles.role'])
            ->orderByDesc('createdAt')
            ->paginate($perPage);

        return response()->json([
            'users' => $users->getCollection()->map(fn (User $user) => ApiPresenter::user($user) + [
                'pageRoles' => $user->userPageRoles->map(fn (UserPageRole $assignment) => [
                    'id' => $assignment->id,
                    'pageType' => $assignment->pageType->value,
                    'institutionId' => $assignment->institutionId,
                    'clubId' => $assignment->clubId,
                    'isActive' => (bool) $assignment->isActive,
                    'role' => [
                        'key' => $assignment->role->key->value,
                        'name' => $assignment->role->name,
                    ],
                ])->all(),
            ])->all(),
            'total' => $total,
            'page' => $users->currentPage(),
            'perPage' => $users->perPage(),
        ]);
    }

    /**
     * POST /api/v1/admin/users
     */
    public function storeUser(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'username' => ['nullable', 'string', 'min:3', 'max:30', 'unique:users,username'],
            'firstName' => ['required', 'string', 'min:2', 'max:50'],
            'lastName' => ['required', 'string', 'min:2', 'max:50'],
            'password' => ['required', 'string', 'min:8'],
            'systemRole' => ['nullable', Rule::enum(UserRole::class)],
            'isActive' => ['nullable', 'boolean'],
        ]);

        $user = User::query()->create([
            'id' => Ids::make(),
            'email' => mb_strtolower(trim($data['email'])),
            'username' => mb_strtolower(trim($data['username'] ?? explode('@', $data['email'])[0])),
            'passwordHash' => Hash::make($data['password']),
            'firstName' => $data['firstName'],
            'lastName' => $data['lastName'],
            'systemRole' => UserRole::from($data['systemRole'] ?? UserRole::USER->value),
            'isActive' => $data['isActive'] ?? true,
        ]);

        AuditLogger::log($request->user(), 'ADMIN_USER_CREATED', 'USER', $user->id, ['email' => $user->email], $request);

        return response()->json(['user' => ApiPresenter::user($user)], 201);
    }

    /**
     * PATCH /api/v1/admin/users/{id}  { isActive, systemRole, firstName, lastName }
     */
    public function updateUser(Request $request, string $id): JsonResponse
    {
        $user = User::query()->findOrFail($id);
        $actor = $request->user();

        $data = $request->validate([
            'firstName' => ['sometimes', 'string', 'min:2', 'max:50'],
            'lastName' => ['sometimes', 'string', 'min:2', 'max:50'],
            'isActive' => ['sometimes', 'boolean'],
            'systemRole' => ['sometimes', Rule::enum(UserRole::class)],
            'password' => ['sometimes', 'string', 'min:8', 'max:100'],
        ]);

        // Réinitialisation du mot de passe par un administrateur (jamais renvoyé
        // dans la réponse, jamais journalisé en clair).
        if (array_key_exists('password', $data)) {
            $user->passwordHash = Hash::make($data['password']);
            unset($data['password']);
        }

        // Never allow locking yourself out of the platform.
        if ($user->id === $actor->id && array_key_exists('isActive', $data) && $data['isActive'] === false) {
            return response()->json(['message' => 'Vous ne pouvez pas désactiver votre propre compte.'], 422);
        }

        if ($user->id === $actor->id && array_key_exists('systemRole', $data) && $data['systemRole'] !== UserRole::SUPER_ADMIN->value) {
            return response()->json(['message' => 'Vous ne pouvez pas retirer votre propre rôle d\'administrateur.'], 422);
        }

        $user->fill($data)->save();

        AuditLogger::log($actor, 'ADMIN_USER_UPDATED', 'USER', $user->id, $data, $request);

        return response()->json([
            'user' => ApiPresenter::user($user->refresh()),
            'message' => 'Utilisateur mis à jour.',
        ]);
    }

    /**
     * POST /api/v1/admin/users/{id}/roles  { systemRole }
     */
    public function assignSystemRole(Request $request, string $id): JsonResponse
    {
        $user = User::query()->findOrFail($id);
        $actor = $request->user();

        $data = $request->validate([
            'systemRole' => ['required', Rule::enum(UserRole::class)],
        ]);

        if ($user->id === $actor->id && $data['systemRole'] !== UserRole::SUPER_ADMIN->value) {
            return response()->json(['message' => 'Vous ne pouvez pas retirer votre propre rôle d\'administrateur.'], 422);
        }

        $user->systemRole = UserRole::from($data['systemRole']);
        $user->save();

        AuditLogger::log($actor, 'ADMIN_USER_ROLE_ASSIGNED', 'USER', $user->id, $data, $request);

        return response()->json([
            'user' => ApiPresenter::user($user->refresh()),
            'message' => 'Rôle système attribué.',
        ]);
    }

    /**
     * DELETE /api/v1/admin/users/{id}/roles
     */
    public function revokeSystemRole(Request $request, string $id): JsonResponse
    {
        $user = User::query()->findOrFail($id);
        $actor = $request->user();

        if ($user->id === $actor->id) {
            return response()->json(['message' => 'Vous ne pouvez pas retirer votre propre rôle d\'administrateur.'], 422);
        }

        $user->systemRole = UserRole::USER;
        $user->save();

        AuditLogger::log($actor, 'ADMIN_USER_ROLE_REVOKED', 'USER', $user->id, [], $request);

        return response()->json([
            'user' => ApiPresenter::user($user->refresh()),
            'message' => 'Rôle système révoqué.',
        ]);
    }

    /**
     * GET /api/v1/admin/institutions?q=&verificationStatus=&page=&per_page=
     *
     * Returns one page of institutions for the certification back-office, the
     * total matching the current filters, and platform-wide aggregates. The
     * aggregates are computed in SQL over the whole table: the screen must never
     * present "300" as if it were the size of the catalogue.
     */
    public function institutions(Request $request): JsonResponse
    {
        $query = Institution::query()->with('category');

        if ($q = trim((string) $request->query('q'))) {
            $needle = \App\Support\SearchText::normalize($q);

            $query->where(fn ($sub) => $sub
                ->where('searchText', 'like', "%{$needle}%")
                ->orWhere('name', 'ilike', "%{$q}%")
                ->orWhere('city', 'ilike', "%{$q}%"));
        }

        if ($status = $request->query('verificationStatus')) {
            $query->where('verificationStatus', $status);
        }

        if (($country = trim((string) $request->query('country'))) !== '') {
            $query->where('country', strtoupper($country));
        }

        if ($continent = \App\Support\Continents::code((string) $request->query('continent'))) {
            $query->where('continent', $continent);
        }

        if (($city = trim((string) $request->query('city'))) !== '') {
            $query->where('city', $city);
        }

        $filteredTotal = (clone $query)->count();

        $perPage = min((int) $request->integer('per_page', 100), 200);
        $page = max(1, (int) $request->integer('page', 1));

        $institutions = $query
            ->orderBy('name')
            ->forPage($page, $perPage)
            ->get();

        return response()->json([
            'institutions' => $institutions->map(fn (Institution $i) => ApiPresenter::institution($i))->all(),
            'total' => $filteredTotal,
            'page' => $page,
            'perPage' => $perPage,
            'lastPage' => max(1, (int) ceil($filteredTotal / $perPage)),
            // Platform-wide figures (independent of the page and the filters).
            'stats' => [
                'total' => Institution::query()->count(),
                'countries' => Institution::query()
                    ->whereNotNull('country')
                    ->where('country', '!=', '')
                    ->distinct()
                    ->count('country'),
                'cities' => Institution::query()
                    ->whereNotNull('city')
                    ->where('city', '!=', '')
                    ->distinct()
                    ->count('city'),
                'verified' => Institution::query()
                    ->where('verificationStatus', VerificationStatus::VERIFIED)
                    ->count(),
            ],
            'categories' => \App\Models\Category::query()
                ->where('type', \App\Enums\CategoryType::INSTITUTION->value)
                ->orderBy('name')
                ->get()
                ->map(fn ($category) => ApiPresenter::category($category))
                ->all(),
        ]);
    }

    /**
     * PATCH /api/v1/admin/institutions/{id}  { verificationStatus }
     */
    public function updateInstitution(Request $request, string $id): JsonResponse
    {
        $institution = Institution::query()->findOrFail($id);
        $actor = $request->user();

        $data = $request->validate([
            'verificationStatus' => ['sometimes', Rule::enum(VerificationStatus::class)],
            'isActive' => ['sometimes', 'boolean'],
        ]);

        $institution->fill($data)->save();

        AuditLogger::log($actor, 'INSTITUTION_CERTIFIED', 'INSTITUTION', $institution->id, [
            'verificationStatus' => $institution->verificationStatus->value,
        ], $request);

        return response()->json([
            'institution' => ApiPresenter::institution($institution->refresh()->load('category')),
            'message' => 'Établissement mis à jour.',
        ]);
    }

    /**
     * POST /api/v1/admin/institutions/import
     *
     * Imports a CSV of institutions into the public directory.
     *
     * - one line per institution, first line = headers (French or English names);
     * - `name` is mandatory, `country` must be an ISO 3166-1 alpha-2 code;
     * - a line whose (name, country) already exists is skipped, or updated when
     *   `update_existing` is set — existing values are never blanked out;
     * - every rejected line is reported with its number and the reason, so a
     *   partially valid file never fails silently.
     */
    public function importInstitutions(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt', 'max:20480'],
            'update_existing' => ['nullable', 'boolean'],
            'dry_run' => ['nullable', 'boolean'],
            'force_similar' => ['nullable', 'boolean'],
        ], [
            'file.required' => 'Aucun fichier reçu.',
            'file.mimes' => 'Le fichier doit être au format CSV.',
            'file.max' => 'Le fichier ne doit pas dépasser 20 Mo.',
        ]);

        $updateExisting = $request->boolean('update_existing');
        $dryRun = $request->boolean('dry_run');
        $forceSimilar = $request->boolean('force_similar');

        $path = $request->file('file')->getRealPath();

        if ($path === false || ! is_readable($path)) {
            return response()->json(['message' => 'Fichier illisible.'], 422);
        }

        $raw = (string) file_get_contents($path);

        // Excel on Windows exports CSV in the system encoding, often not UTF-8.
        if (! mb_check_encoding($raw, 'UTF-8')) {
            $raw = mb_convert_encoding($raw, 'UTF-8', 'Windows-1252');
        }

        $raw = preg_replace('/^\xEF\xBB\xBF/', '', $raw) ?? $raw; // strip BOM
        $lines = preg_split('/\r\n|\r|\n/', $raw) ?: [];

        if (count($lines) < 2) {
            return response()->json(['message' => 'Le fichier est vide (en-tête + au moins une ligne attendus).'], 422);
        }

        $delimiter = substr_count($lines[0], ';') > substr_count($lines[0], ',') ? ';' : ',';

        $headers = array_map(
            fn ($header) => $this->canonicalImportKey((string) $header),
            str_getcsv($lines[0], $delimiter, '"', '\\')
        );

        if (! in_array('name', $headers, true)) {
            return response()->json([
                'message' => 'Colonne obligatoire manquante : « name » (ou « nom »).',
                'headers' => $headers,
            ], 422);
        }

        // Existing (name, country) pairs, to detect duplicates without N queries.
        // Acronyms are indexed too: the official list names an institution
        // "Ecole Supérieure … (ESGIS)" while the directory already holds
        // "ESGIS Togo" — same institution, two spellings.
        $existing = [];
        $acronymIndex = [];
        $baseIndex = [];

        foreach (DB::table('institutions')->select('id', 'name', 'country', 'slug', 'acronym')->get() as $row) {
            $existing[$this->importKey((string) $row->name, (string) $row->country)] = $row;

            foreach ($this->acronymTokens((string) $row->name, $row->acronym) as $token) {
                $acronymIndex[mb_strtoupper((string) $row->country).'|'.$token] ??= $row;
            }

            // Base name without its trailing parenthetical: catches
            // "Knowbridge University Institute" vs "Knowbridge University Institute (Sokodé)".
            // The parenthetical flag avoids flagging two distinct entities that
            // simply share a name: "Ecole … des Affaires (ESA-Agoè)" and
            // "Ecole … des Affaires (ESA-Kara)" are different institutions.
            $baseIndex[mb_strtoupper((string) $row->country).'|'.$this->baseName((string) $row->name)][] = [
                'name' => (string) $row->name,
                'hasParenthetical' => $this->hasTrailingParenthetical((string) $row->name),
            ];
        }

        $usedSlugs = DB::table('institutions')->pluck('slug')->flip()->all();

        $report = [
            'created' => 0,
            'updated' => 0,
            'skipped' => 0,
            'similar' => 0,
            'errors' => [],
            'warnings' => [],
            'total' => 0,
        ];
        $buffer = [];
        $now = now();

        for ($index = 1; $index < count($lines); $index++) {
            $line = trim($lines[$index]);

            if ($line === '') {
                continue;
            }

            $report['total']++;
            $lineNumber = $index + 1;
            $values = str_getcsv($line, $delimiter, '"', '\\');

            if (count($values) < count($headers)) {
                $values = array_pad($values, count($headers), '');
            }

            $row = [];

            foreach ($headers as $position => $key) {
                if ($key === '') {
                    continue;
                }

                $row[$key] = trim((string) ($values[$position] ?? ''));
            }

            $name = $row['name'] ?? '';

            if ($name === '' || mb_strlen($name) < 2) {
                $report['errors'][] = ['line' => $lineNumber, 'message' => 'Nom manquant ou trop court.'];
                continue;
            }

            $country = mb_strtoupper($row['country'] ?? '');

            if ($country !== '' && ! preg_match('/^[A-Z]{2}$/', $country)) {
                $report['errors'][] = ['line' => $lineNumber, 'message' => "Code pays invalide « {$country} » (ISO 2 lettres attendu, ex. TG)."];
                continue;
            }

            $continent = $country !== '' ? \App\Support\Continents::forCountry($country) : null;

            if ($country !== '' && $continent === null) {
                $report['errors'][] = ['line' => $lineNumber, 'message' => "Code pays inconnu « {$country} »."];
                continue;
            }

            $key = $this->importKey($name, $country);

            // Fall back to the acronym when the spelling differs.
            if (! isset($existing[$key])) {
                $acronym = $this->cleanAcronym($row['acronym'] ?? '');

                if ($acronym !== '' && isset($acronymIndex[$country.'|'.$acronym])) {
                    $existing[$key] = $acronymIndex[$country.'|'.$acronym];
                }
            }

            if (isset($existing[$key])) {
                if (! $updateExisting) {
                    $report['skipped']++;
                    continue;
                }

                $report['updated']++;
                if ($dryRun) {
                    continue;
                }

                // Only fill/refresh the fields provided; never blank a value.
                $patch = array_filter([
                    'acronym' => $row['acronym'] ?? null,
                    'description' => $row['description'] ?? null,
                    'longDescription' => $row['longDescription'] ?? null,
                    'city' => $row['city'] ?? null,
                    'countryName' => $row['countryName'] ?? null,
                    'website' => $row['website'] ?? null,
                    'address' => $row['address'] ?? null,
                    'phone' => $row['phone'] ?? null,
                    'email' => $row['email'] ?? null,
                    'type' => $row['type'] ?? null,
                ], fn ($value) => $value !== null && $value !== '');

                if ($patch !== []) {
                    DB::table('institutions')->where('id', $existing[$key]->id)->update($patch + ['updatedAt' => $now]);
                }

                continue;
            }

            // Même nom de base, orthographe différente : « Knowbridge University
            // Institute » vs « … (Sokodé) ». La comparaison n'a de sens que si
            // l'une des deux dénominations n'a pas de parenthèse finale — sinon
            // ce sont deux entités distinctes (« … (ESA-Agoè) » et « … (ESA-Kara) »).
            $baseKey = $country.'|'.$this->baseName($name);
            $hasParenthetical = $this->hasTrailingParenthetical($name);

            $candidates = array_values(array_filter(
                $baseIndex[$baseKey] ?? [],
                fn (array $candidate) => $candidate['hasParenthetical'] !== $hasParenthetical
            ));

            if ($candidates !== [] && ! $forceSimilar) {
                $names = array_values(array_unique(array_column($candidates, 'name')));

                $report['similar']++;
                $report['warnings'][] = [
                    'line' => $lineNumber,
                    'message' => "« {$name} » ressemble à une fiche déjà présente : ".implode(' · ', $names).'.',
                    'candidates' => $names,
                ];

                continue;
            }

            $report['created']++;

            if ($dryRun) {
                continue;
            }

            $slug = $this->importSlug($name, $country !== '' ? $country : 'xx', $usedSlugs);

            $buffer[] = [
                'id' => Ids::make(),
                'name' => mb_substr($name, 0, 200),
                'acronym' => ($row['acronym'] ?? '') !== '' ? mb_substr($row['acronym'], 0, 80) : null,
                'slug' => $slug,
                'externalSource' => 'CSV',
                'description' => $row['description'] ?? null,
                'longDescription' => $row['longDescription'] ?? null,
                'type' => ($row['type'] ?? '') !== '' ? mb_substr($row['type'], 0, 60) : null,
                'foundedYear' => isset($row['foundedYear']) && is_numeric($row['foundedYear']) ? (int) $row['foundedYear'] : null,
                'address' => $row['address'] ?? null,
                'city' => ($row['city'] ?? '') !== '' ? mb_substr($row['city'], 0, 120) : null,
                'country' => $country !== '' ? $country : 'XX',
                'countryName' => ($row['countryName'] ?? '') !== '' ? mb_substr($row['countryName'], 0, 120) : null,
                'continent' => $continent,
                'phone' => $row['phone'] ?? null,
                'email' => $row['email'] ?? null,
                'website' => ($row['website'] ?? '') !== '' ? mb_substr($row['website'], 0, 300) : null,
                'aliases' => null,
                'searchText' => \App\Support\SearchText::build([
                    $name,
                    $row['acronym'] ?? null,
                    $row['city'] ?? null,
                    $row['countryName'] ?? null,
                ]),
                'verificationStatus' => VerificationStatus::UNVERIFIED->value,
                'isActive' => true,
                'subscriberCount' => 0,
                'createdAt' => $now,
                'updatedAt' => $now,
            ];

            $existing[$key] = (object) ['id' => $buffer[array_key_last($buffer)]['id']];

            // Also index the base name so a second identical line in the same
            // file is reported as a probable duplicate.
            $baseIndex[$baseKey][] = ['name' => $name, 'hasParenthetical' => $hasParenthetical];

            $newAcronym = $this->cleanAcronym($row['acronym'] ?? '');

            if ($newAcronym !== '') {
                $acronymIndex[$country.'|'.$newAcronym] ??= $existing[$key];
            }
        }

        if ($buffer !== [] && ! $dryRun) {
            foreach (array_chunk($buffer, 200) as $chunk) {
                DB::table('institutions')->insertOrIgnore($chunk);
            }
        }

        \Illuminate\Support\Facades\Cache::forget('institutions:facets');

        return response()->json([
            'report' => $report,
            'dryRun' => $dryRun,
            'message' => $dryRun
                ? 'Simulation terminée : aucun établissement écrit.'
                : sprintf(
                    '%d créé(s), %d mis à jour, %d ignoré(s), %d doublon(s) probable(s), %d erreur(s).',
                    $report['created'],
                    $report['updated'],
                    $report['skipped'],
                    $report['similar'],
                    count($report['errors'])
                ),
        ]);
    }

    /** Normalises a CSV header to a canonical key. */
    private function canonicalImportKey(string $header): string
    {
        $header = \App\Support\SearchText::normalize($header);

        return match (true) {
            in_array($header, ['name', 'nom', 'universite', 'etablissement', 'institution'], true) => 'name',
            in_array($header, ['acronym', 'sigle', 'acronyme'], true) => 'acronym',
            in_array($header, ['country', 'pays', 'code pays', 'code_pays'], true) => 'country',
            in_array($header, ['countryname', 'nom du pays', 'nom_pays'], true) => 'countryName',
            in_array($header, ['city', 'ville'], true) => 'city',
            in_array($header, ['type', 'type etablissement'], true) => 'type',
            in_array($header, ['website', 'site', 'site web', 'site_web', 'url'], true) => 'website',
            in_array($header, ['foundedyear', 'annee', 'annee de fondation', 'annee_fondation'], true) => 'foundedYear',
            in_array($header, ['description', 'description courte'], true) => 'description',
            in_array($header, ['longdescription', 'description longue'], true) => 'longDescription',
            in_array($header, ['address', 'adresse'], true) => 'address',
            in_array($header, ['phone', 'telephone', 'tel'], true) => 'phone',
            in_array($header, ['email', 'mail', 'courriel'], true) => 'email',
            default => '',
        };
    }

    private function importKey(string $name, string $country): string
    {
        return \App\Support\SearchText::normalize($name).'|'.mb_strtoupper($country);
    }

    /**
     * Nom sans sa parenthèse finale, normalisé.
     *
     * « Knowbridge University Institute (Sokodé) » → « knowbridge university institute »
     * « École Supérieure des Affaires » → « ecole superieure des affaires »
     */
    private function baseName(string $name): string
    {
        $withoutParenthetical = preg_replace('/\s*\([^)]*\)\s*$/u', '', $name) ?? $name;

        return \App\Support\SearchText::normalize($withoutParenthetical);
    }

    /** La dénomination se termine-t-elle par « (…) » ? */
    private function hasTrailingParenthetical(string $name): bool
    {
        return (bool) preg_match('/\([^)]*\)\s*$/u', $name);
    }

    /** Uppercase, punctuation-free form of an acronym. */
    private function cleanAcronym(?string $acronym): string
    {
        $acronym = preg_replace('/[^A-Za-z0-9]/', '', (string) $acronym) ?? '';

        return mb_strtoupper($acronym);
    }

    /**
     * Acronym-like tokens found in an institution name.
     *
     * "ESGIS Togo" → ESGIS · "ESAG-NDE" → ESAGNDE · "Université de Lomé (UL)" → UL
     *
     * @return list<string>
     */
    private function acronymTokens(string $name, ?string $storedAcronym = null): array
    {
        $tokens = [];

        if ($storedAcronym !== null && trim($storedAcronym) !== '') {
            $tokens[] = $this->cleanAcronym($storedAcronym);
        }

        foreach (preg_split('/\s+/', $name) ?: [] as $word) {
            $clean = preg_replace('/[^A-Za-z0-9]/', '', $word) ?? '';

            // Short tokens (UL, UK) are ambiguous; keep 3+ characters that are
            // entirely uppercase.
            if (mb_strlen($clean) >= 3 && $clean === mb_strtoupper($clean)) {
                $tokens[] = $clean;
            }
        }

        $whole = preg_replace('/[^A-Za-z0-9]/', '', $name) ?? '';

        if (mb_strlen($whole) >= 3 && $whole === mb_strtoupper($whole)) {
            $tokens[] = $whole;
        }

        return array_values(array_unique($tokens));
    }

    /**
     * @param  array<string, mixed>  $usedSlugs
     */
    private function importSlug(string $name, string $country, array &$usedSlugs): string
    {
        $base = \Illuminate\Support\Str::slug($name);
        $base = $base !== '' ? $base : 'etablissement';
        $base = mb_substr($base, 0, 170).'-'.mb_strtolower($country);
        $slug = $base;
        $suffix = 2;

        while (isset($usedSlugs[$slug])) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        $usedSlugs[$slug] = true;

        return $slug;
    }

    /**
     * DELETE /api/v1/admin/institutions/{id}
     */
    public function destroyInstitution(Request $request, string $id): JsonResponse
    {
        $institution = Institution::query()->findOrFail($id);

        AuditLogger::log($request->user(), 'INSTITUTION_DELETED', 'INSTITUTION', $institution->id, [
            'name' => $institution->name,
        ], $request);

        $institution->delete();

        return response()->json(['success' => true, 'message' => 'Établissement supprimé.']);
    }
}
