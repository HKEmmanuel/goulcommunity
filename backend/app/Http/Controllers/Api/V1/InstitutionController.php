<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\PageType;
use App\Enums\VerificationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ApiPresenter;
use App\Models\Institution;
use App\Models\User;
use App\Support\Ids;
use App\Support\PageAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class InstitutionController extends Controller
{
    public function __construct(private readonly PageAccess $access) {}

    /**
     * GET /api/v1/institutions
     * Public directory with search and filters.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = min((int) $request->integer('per_page', 50), 100);

        $query = Institution::query()
            ->with('category')
            ->where('isActive', true);

        $needle = '';

        if ($q = trim((string) $request->query('q'))) {
            $needle = \App\Support\SearchText::normalize($q);

            $query->where(function ($sub) use ($needle, $q) {
                $sub->where('searchText', 'like', "%{$needle}%")
                    // Fallback for rows saved before the column existed.
                    ->orWhere('name', 'ilike', "%{$q}%")
                    ->orWhere('city', 'ilike', "%{$q}%");
            });
        }

        if ($city = $request->query('city')) {
            $query->where('city', $city);
        }

        if ($country = $request->query('country')) {
            $query->where('country', $country);
        }

        if ($continent = \App\Support\Continents::code((string) $request->query('continent'))) {
            $query->where('continent', $continent);
        }

        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        if ($category = $request->query('category')) {
            $query->whereHas('category', fn ($sub) => $sub->where('slug', $category));
        }

        // Diploma level ("licence", "master"…) and field of study, matched on the
        // normalised search column so accents never matter.
        if ($program = trim((string) $request->query('program'))) {
            $needle = \App\Support\SearchText::normalize($program);
            $query->where('searchText', 'like', "%{$needle}%");
        }

        if ($domain = trim((string) $request->query('domain'))) {
            $needle = \App\Support\SearchText::normalize($domain);
            $query->where('searchText', 'like', "%{$needle}%");
        }

        if ($request->boolean('verified')) {
            $query->where('verificationStatus', VerificationStatus::VERIFIED);
        }

        // Relevance first: names starting with the query, then a word inside the
        // name, then the rest. The chosen sort breaks ties.
        if ($needle !== '') {
            $query->orderByRaw(
                'CASE WHEN "searchText" LIKE ? THEN 0 WHEN "searchText" LIKE ? THEN 1 ELSE 2 END',
                [$needle.'%', '% '.$needle.'%']
            );
        }

        $query->orderBy(match ($request->query('sort')) {
            'subscribers' => 'subscriberCount',
            'created' => 'createdAt',
            default => 'name',
        }, $request->query('sort') === 'name' || ! $request->query('sort') ? 'asc' : 'desc');

        $total = (clone $query)->count();

        $institutions = $query
            ->withCount(['clubs' => fn ($sub) => $sub->where('isActive', true)])
            ->paginate($perPage);

        return response()->json([
            'institutions' => $institutions->getCollection()
                ->map(fn (Institution $institution) => ApiPresenter::institution($institution) + [
                    'clubsCount' => $institution->clubs_count,
                ])->all(),
            'total' => $total,
            'page' => $institutions->currentPage(),
            'perPage' => $institutions->perPage(),
        ]);
    }

    /**
     * GET /api/v1/institutions/cities?country=TG
     *
     * Distinct cities for one country, most populated first. Needed by the
     * directory's "Ville" selector: a global top-N list would never contain the
     * cities of a small country. Cached for 10 minutes (catalogue is static).
     */
    public function cities(Request $request): JsonResponse
    {
        $country = strtoupper(trim((string) $request->query('country')));
        $continent = \App\Support\Continents::code((string) $request->query('continent'));
        $limit = min((int) $request->integer('limit', 300), 500);

        // A country is narrower than a continent: when both are given, the
        // country wins.
        $scope = mb_strlen($country) === 2 ? $country : ($continent ?? 'ALL');

        $cacheKey = 'institutions:cities:'.$scope.':'.$limit;

        $payload = \Illuminate\Support\Facades\Cache::remember($cacheKey, now()->addMinutes(10), function () use ($country, $continent, $limit, $scope) {
            $query = DB::table('institutions')
                ->where('isActive', true)
                ->whereNotNull('city')
                ->where('city', '!=', '');

            if (mb_strlen($country) === 2) {
                $query->where('country', $country);
            } elseif ($continent !== null) {
                $query->where('continent', $continent);
            }

            $rows = $query
                ->select('city as name', DB::raw('count(*) as count'))
                ->groupBy('city')
                ->orderByDesc('count')
                ->orderBy('city')
                ->limit($limit)
                ->get();

            return [
                'scope' => $scope,
                'country' => mb_strlen($country) === 2 ? $country : null,
                'continent' => mb_strlen($country) === 2 ? null : $continent,
                'cities' => $rows->map(fn ($row) => [
                    'name' => $row->name,
                    'count' => (int) $row->count,
                ])->all(),
            ];
        });

        return response()->json($payload);
    }

    /**
     * GET /api/v1/institutions/facets
     *
     * Aggregations used by the directory filters. Computed in SQL so the client
     * never has to download the whole catalogue (27k+ institutions).
     */
    public function facets(): JsonResponse
    {
        // Aggregations over ~32k rows: computed at most every ten minutes, and
        // invalidated whenever an institution is written (see Institution model).
        $payload = \Illuminate\Support\Facades\Cache::remember(
            'institutions:facets',
            now()->addMinutes(10),
            function () {
                $base = fn () => DB::table('institutions')->where('isActive', true);

                $countries = $base()
                    ->whereNotNull('country')
                    ->where('country', '!=', '')
                    ->select(
                        'country as code',
                        DB::raw('max("countryName") as name'),
                        DB::raw('max(continent) as continent'),
                        DB::raw('count(*) as count')
                    )
                    ->groupBy('country')
                    ->orderByDesc('count')
                    ->get();

                $continents = $base()
                    ->whereNotNull('continent')
                    ->select('continent as code', DB::raw('count(*) as count'))
                    ->groupBy('continent')
                    ->orderByDesc('count')
                    ->get();

                $cities = $base()
                    ->whereNotNull('city')
                    ->where('city', '!=', '')
                    ->select('city', 'country', DB::raw('count(*) as count'))
                    ->groupBy('city', 'country')
                    ->orderByDesc('count')
                    ->limit(60)
                    ->get();

                $types = $base()
                    ->whereNotNull('type')
                    ->select('type', DB::raw('count(*) as count'))
                    ->groupBy('type')
                    ->orderByDesc('count')
                    ->get();

                // Domains live in a JSON column: aggregate them in PHP (only rows
                // that actually have domains are loaded).
                $domainCounts = [];

                foreach ($base()->whereNotNull('domains')->pluck('domains') as $json) {
                    $decoded = json_decode((string) $json, true);

                    if (! is_array($decoded)) {
                        continue;
                    }

                    foreach ($decoded as $domain) {
                        if (is_string($domain) && trim($domain) !== '') {
                            $domainCounts[$domain] = ($domainCounts[$domain] ?? 0) + 1;
                        }
                    }
                }

                arsort($domainCounts);

                $domains = collect($domainCounts)
                    ->take(30)
                    ->map(fn ($count, $name) => ['name' => $name, 'count' => $count])
                    ->values()
                    ->all();

                // Diploma levels are not provided by the registry, so expose how
                // many institutions actually declare each level. The UI can then
                // avoid offering a filter that would always return nothing.
                $programs = [];

                foreach (['licence', 'master', 'ingenieur', 'doctorat', 'bts'] as $level) {
                    $programs[] = [
                        'code' => $level,
                        'count' => $base()->where('searchText', 'like', "%{$level}%")->count(),
                    ];
                }

                return [
                    'total' => $base()->count(),
                    'countries' => $countries->map(fn ($row) => [
                        'code' => $row->code,
                        // The registry name is kept as a fallback for territories
                        // and areas the local reference list does not cover.
                        'name' => $row->name,
                        'continent' => $row->continent,
                        'count' => (int) $row->count,
                    ])->all(),
                    'continents' => $continents->map(fn ($row) => [
                        'code' => $row->code,
                        'name' => \App\Support\Continents::name((string) $row->code),
                        'count' => (int) $row->count,
                    ])->all(),
                    'cities' => $cities->map(fn ($row) => [
                        'name' => $row->city,
                        'country' => $row->country,
                        'count' => (int) $row->count,
                    ])->all(),
                    'types' => $types->map(fn ($row) => [
                        'code' => $row->type,
                        'count' => (int) $row->count,
                    ])->all(),
                    'domains' => $domains,
                    'programs' => $programs,
                ];
            }
        );

        return response()->json($payload);
    }

    /**
     * GET /api/v1/institutions/search?q=
     * Lightweight autocomplete used by the club creation form.
     */
    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        $needle = \App\Support\SearchText::normalize($q);

        $institutions = Institution::query()
            ->where('isActive', true)
            ->when($needle !== '', fn ($sub) => $sub->where('searchText', 'like', "%{$needle}%"))
            ->orderBy('name')
            ->limit(20)
            ->get()
            ->map(fn (Institution $institution) => [
                'id' => $institution->id,
                'name' => $institution->name,
                'slug' => $institution->slug,
                'logo' => $institution->logo,
                'city' => $institution->city,
                'country' => $institution->country,
            ])
            ->all();

        return response()->json(['institutions' => $institutions]);
    }

    /**
     * GET /api/v1/institutions/{slug}
     * Public profile: info, active clubs and published posts.
     */
    public function show(string $slug): JsonResponse
    {
        $institution = Institution::query()
            ->with(['category', 'activeClubs.category'])
            ->where(fn ($q) => $q->where('slug', $slug)->orWhere('id', $slug))
            ->firstOrFail();

        return response()->json([
            'institution' => ApiPresenter::institution($institution),
        ]);
    }

    /**
     * POST /api/v1/institutions
     * Platform administrators create institutions; managers may then be attached.
     */
    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()?->isSuperAdmin(), 403, 'Réservé aux administrateurs.');

        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:200'],
            'slug' => ['nullable', 'string', 'max:200', Rule::unique('institutions', 'slug')],
            'description' => ['nullable', 'string'],
            'longDescription' => ['nullable', 'string'],
            'type' => ['nullable', 'string', 'max:60'],
            'motto' => ['nullable', 'string', 'max:300'],
            'foundedYear' => ['nullable', 'integer', 'min:1800', 'max:2100'],
            'address' => ['nullable', 'string'],
            'city' => ['nullable', 'string', 'max:120'],
            'country' => ['nullable', 'string', 'size:2'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:255'],
            'website' => ['nullable', 'string', 'max:300'],
            'logo' => ['nullable', 'string', 'max:500'],
            'coverImage' => ['nullable', 'string', 'max:500'],
            'categoryId' => ['nullable', 'string', 'exists:categories,id'],
            'verificationStatus' => ['nullable', Rule::enum(VerificationStatus::class)],
            'programs' => ['nullable'],
            'domains' => ['nullable'],
            'socialLinks' => ['nullable'],
        ]);

        $institution = Institution::query()->create([
            ...$data,
            'id' => Ids::make(),
            'slug' => Ids::uniqueSlug('institutions', $data['slug'] ?? $data['name']),
            'country' => $data['country'] ?? 'TG',
            'programs' => is_array($data['programs'] ?? null) ? json_encode($data['programs']) : ($data['programs'] ?? null),
            'domains' => is_array($data['domains'] ?? null) ? json_encode($data['domains']) : ($data['domains'] ?? null),
            'socialLinks' => is_array($data['socialLinks'] ?? null) ? json_encode($data['socialLinks']) : ($data['socialLinks'] ?? null),
        ]);

        return response()->json([
            'institution' => ApiPresenter::institution($institution->load('category')),
        ], 201);
    }

    /**
     * PATCH /api/v1/institutions/{id}
     * MANAGE_INFO on the institution, or platform administrator.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $institution = Institution::query()->findOrFail($id);
        $user = $request->user();

        if (! $user->isSuperAdmin()) {
            $this->access->authorize($user, PageType::INSTITUTION, $institution->id, 'MANAGE_INFO');
        }

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:200'],
            'slug' => ['sometimes', 'string', 'max:200', Rule::unique('institutions', 'slug')->ignore($institution->id)],
            'description' => ['sometimes', 'nullable', 'string'],
            'longDescription' => ['sometimes', 'nullable', 'string'],
            'type' => ['sometimes', 'nullable', 'string', 'max:60'],
            'motto' => ['sometimes', 'nullable', 'string', 'max:300'],
            'foundedYear' => ['sometimes', 'nullable', 'integer', 'min:1800', 'max:2100'],
            'address' => ['sometimes', 'nullable', 'string'],
            'city' => ['sometimes', 'nullable', 'string', 'max:120'],
            'country' => ['sometimes', 'nullable', 'string', 'size:2'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'website' => ['sometimes', 'nullable', 'string', 'max:300'],
            'logo' => ['sometimes', 'nullable', 'string', 'max:500'],
            'coverImage' => ['sometimes', 'nullable', 'string', 'max:500'],
            'categoryId' => ['sometimes', 'nullable', 'string', 'exists:categories,id'],
            'isActive' => ['sometimes', 'boolean'],
            'verificationStatus' => ['sometimes', Rule::enum(VerificationStatus::class)],
            'programs' => ['sometimes', 'nullable'],
            'domains' => ['sometimes', 'nullable'],
            'socialLinks' => ['sometimes', 'nullable'],
            'accreditations' => ['sometimes', 'nullable', 'string'],
            'campusList' => ['sometimes', 'nullable', 'string'],
            'faculties' => ['sometimes', 'nullable', 'string'],
        ]);

        // Only platform administrators may change the certification status.
        if (array_key_exists('verificationStatus', $data) && ! $user->isSuperAdmin()) {
            unset($data['verificationStatus']);
        }

        foreach (['programs', 'domains', 'socialLinks'] as $jsonField) {
            if (array_key_exists($jsonField, $data) && is_array($data[$jsonField])) {
                $data[$jsonField] = json_encode($data[$jsonField]);
            }
        }

        $institution->fill($data)->save();

        return response()->json([
            'institution' => ApiPresenter::institution($institution->refresh()->load('category')),
            'message' => 'Établissement mis à jour.',
        ]);
    }
}
