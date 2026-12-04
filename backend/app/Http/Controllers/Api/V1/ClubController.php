<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\PageType;
use App\Enums\RoleKey;
use App\Enums\VerificationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ApiPresenter;
use App\Models\Club;
use App\Models\Institution;
use App\Models\Role;
use App\Models\UserPageRole;
use App\Support\AuditLogger;
use App\Support\Ids;
use App\Support\PageAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ClubController extends Controller
{
    public function __construct(private readonly PageAccess $access) {}

    /**
     * GET /api/v1/clubs
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = min((int) $request->integer('per_page', 50), 100);

        $query = Club::query()
            ->with(['category', 'institution:id,name,slug,logo,country,city'])
            ->where('isActive', true);

        if ($q = trim((string) $request->query('q'))) {
            $query->where(fn ($sub) => $sub
                ->where('name', 'ilike', "%{$q}%")
                ->orWhere('description', 'ilike', "%{$q}%")
                ->orWhere('city', 'ilike', "%{$q}%"));
        }

        if ($institution = $request->query('institution')) {
            $query->whereHas('institution', fn ($sub) => $sub->where('slug', $institution)->orWhere('id', $institution));
        }

        if ($category = $request->query('category')) {
            $query->whereHas('category', fn ($sub) => $sub->where('slug', $category)->orWhere('id', $category));
        }

        if ($city = $request->query('city')) {
            $query->where('city', $city);
        }

        // Filtre pays : sert à mettre en avant les clubs proches du visiteur.
        if ($country = $request->query('country')) {
            $query->where('country', mb_strtoupper((string) $country));
        }

        if ($request->boolean('verified')) {
            $query->where('verificationStatus', VerificationStatus::VERIFIED);
        }

        $query->orderBy(match ($request->query('sort')) {
            'subscribers' => 'subscriberCount',
            'created' => 'createdAt',
            default => 'name',
        }, in_array($request->query('sort'), ['subscribers', 'created'], true) ? 'desc' : 'asc');

        $total = (clone $query)->count();
        $clubs = $query->paginate($perPage);

        return response()->json([
            'clubs' => $clubs->getCollection()->map(fn (Club $club) => ApiPresenter::club($club))->all(),
            'total' => $total,
            'page' => $clubs->currentPage(),
            'perPage' => $clubs->perPage(),
        ]);
    }

    /**
     * GET /api/v1/clubs/{slug}
     *
     * Public information only. The management view (which exposes join
     * requests and requester names) lives behind /clubs/{id}/management.
     */
    public function show(string $slug): JsonResponse
    {
        $club = Club::query()
            ->with([
                'category',
                'institution:id,name,slug,logo,country,city',
                'parentClub:id,name,slug,logo,coverImage',
                'subClubs:id,name,slug,logo,description',
            ])
            ->where(fn ($q) => $q->where('slug', $slug)->orWhere('id', $slug))
            ->firstOrFail();

        return response()->json(['club' => ApiPresenter::club($club)]);
    }

    /**
     * GET /api/v1/clubs/{id}/management
     * Team management payload: requires MANAGE_INFO on the club.
     */
    public function management(Request $request, string $id): JsonResponse
    {
        $club = Club::query()->findOrFail($id);

        $this->access->authorize($request->user(), PageType::CLUB, $club->id, 'MANAGE_INFO');

        $club->load([
            'category',
            'institution:id,name,slug,logo,country,city',
            'parentClub:id,name,slug,logo',
            'subClubs:id,name,slug,logo',
            'outgoingAffiliations.targetClub:id,name,slug,logo',
            'outgoingAffiliations.requestedBy:id,firstName,lastName',
            'incomingAffiliations' => fn ($q) => $q->where('status', 'PENDING'),
            'incomingAffiliations.sourceClub:id,name,slug,logo,description',
            'incomingAffiliations.requestedBy:id,firstName,lastName',
        ]);

        return response()->json(['club' => ApiPresenter::club($club)]);
    }

    /**
     * POST /api/v1/clubs
     * Any authenticated user can create a club and becomes its president.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:200'],
            'description' => ['nullable', 'string', 'max:5000'],
            'longDescription' => ['nullable', 'string'],
            'slug' => ['nullable', 'string', 'max:200'],
            'motto' => ['nullable', 'string', 'max:300'],
            'foundedYear' => ['nullable', 'string', 'max:20'],
            'meetingPlace' => ['nullable', 'string', 'max:200'],
            'meetingSchedule' => ['nullable', 'string', 'max:200'],
            'membershipFee' => ['nullable', 'string', 'max:120'],
            'targetAudience' => ['nullable', 'string', 'max:300'],
            'registrationNumber' => ['nullable', 'string', 'max:120'],
            'institutionId' => ['nullable', 'string'],
            'categoryId' => ['nullable', 'string', 'exists:categories,id'],
            'city' => ['nullable', 'string', 'max:120'],
            'country' => ['nullable', 'string', 'size:2'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'website' => ['nullable', 'string', 'max:300'],
            'logo' => ['nullable', 'string', 'max:500'],
            'coverImage' => ['nullable', 'string', 'max:500'],
        ]);

        $user = $request->user();

        // Accept either an id or a slug for the parent institution.
        $institutionId = null;
        if (! empty($data['institutionId'])) {
            $institutionId = Institution::query()
                ->where(fn ($q) => $q->where('id', $data['institutionId'])->orWhere('slug', $data['institutionId']))
                ->value('id');

            if (! $institutionId) {
                return response()->json([
                    'message' => 'Établissement introuvable.',
                    'errors' => ['institutionId' => ['Établissement introuvable.']],
                ], 422);
            }
        }

        $club = DB::transaction(function () use ($data, $user, $institutionId) {
            $club = Club::query()->create([
                'id' => Ids::make(),
                'name' => $data['name'],
                'slug' => Ids::uniqueSlug('clubs', $data['slug'] ?? $data['name']),
                'description' => $data['description'] ?? null,
                'longDescription' => $data['longDescription'] ?? null,
                'motto' => $data['motto'] ?? null,
                'foundedYear' => $data['foundedYear'] ?? null,
                'meetingPlace' => $data['meetingPlace'] ?? null,
                'meetingSchedule' => $data['meetingSchedule'] ?? null,
                'membershipFee' => $data['membershipFee'] ?? null,
                'targetAudience' => $data['targetAudience'] ?? null,
                'registrationNumber' => $data['registrationNumber'] ?? null,
                'institutionId' => $institutionId,
                'categoryId' => $data['categoryId'] ?? null,
                'city' => $data['city'] ?? null,
                'country' => $data['country'] ?? 'TG',
                'email' => $data['email'] ?? null,
                'phone' => $data['phone'] ?? null,
                'website' => $data['website'] ?? null,
                'logo' => $data['logo'] ?? null,
                'coverImage' => $data['coverImage'] ?? null,
                'verificationStatus' => VerificationStatus::UNVERIFIED,
            ]);

            // The creator immediately becomes the acting president of the club.
            $presidentRole = Role::query()->where('key', RoleKey::CLUB_PRESIDENT->value)->firstOrFail();

            UserPageRole::query()->create([
                'id' => Ids::make(),
                'userId' => $user->id,
                'roleId' => $presidentRole->id,
                'pageType' => PageType::CLUB,
                'clubId' => $club->id,
                'acceptedAt' => now(),
                'isActive' => true,
            ]);

            AuditLogger::log($user, 'CLUB_CREATED', 'CLUB', $club->id, ['name' => $club->name]);

            return $club;
        });

        $this->access->flush();

        return response()->json([
            'club' => ApiPresenter::club($club->load(['category', 'institution:id,name,slug,logo,country,city'])),
            'message' => 'Club créé avec succès.',
        ], 201);
    }

    /**
     * PATCH /api/v1/clubs/{id}
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $club = Club::query()->findOrFail($id);

        $this->access->authorize($request->user(), PageType::CLUB, $club->id, 'MANAGE_INFO');

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:200'],
            'slug' => ['sometimes', 'string', 'max:200', Rule::unique('clubs', 'slug')->ignore($club->id)],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'longDescription' => ['sometimes', 'nullable', 'string'],
            'motto' => ['sometimes', 'nullable', 'string', 'max:300'],
            'foundedYear' => ['sometimes', 'nullable', 'string', 'max:20'],
            'meetingPlace' => ['sometimes', 'nullable', 'string', 'max:200'],
            'meetingSchedule' => ['sometimes', 'nullable', 'string', 'max:200'],
            'membershipFee' => ['sometimes', 'nullable', 'string', 'max:120'],
            'targetAudience' => ['sometimes', 'nullable', 'string', 'max:300'],
            'registrationNumber' => ['sometimes', 'nullable', 'string', 'max:120'],
            'categoryId' => ['sometimes', 'nullable', 'string', 'exists:categories,id'],
            'institutionId' => ['sometimes', 'nullable', 'string'],
            'parentClubId' => ['sometimes', 'nullable', 'string', 'exists:clubs,id'],
            'city' => ['sometimes', 'nullable', 'string', 'max:120'],
            'country' => ['sometimes', 'nullable', 'string', 'size:2'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'website' => ['sometimes', 'nullable', 'string', 'max:300'],
            'logo' => ['sometimes', 'nullable', 'string', 'max:500'],
            'coverImage' => ['sometimes', 'nullable', 'string', 'max:500'],
            'socialLinks' => ['sometimes', 'nullable'],
        ]);

        if (array_key_exists('socialLinks', $data) && is_array($data['socialLinks'])) {
            $data['socialLinks'] = json_encode($data['socialLinks']);
        }

        if (array_key_exists('institutionId', $data) && $data['institutionId']) {
            $data['institutionId'] = Institution::query()
                ->where(fn ($q) => $q->where('id', $data['institutionId'])->orWhere('slug', $data['institutionId']))
                ->value('id');
        }

        // Never let a club become its own parent.
        if (($data['parentClubId'] ?? null) === $club->id) {
            $data['parentClubId'] = null;
        }

        $club->fill($data)->save();

        return response()->json([
            'club' => ApiPresenter::club($club->refresh()->load(['category', 'institution:id,name,slug,logo,country,city', 'parentClub:id,name,slug,logo', 'subClubs:id,name,slug,logo'])),
            'message' => 'Club mis à jour.',
        ]);
    }

    /**
     * DELETE /api/v1/clubs/{id}
     * Only a page owner or a platform administrator may delete a club.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $club = Club::query()->findOrFail($id);
        $user = $request->user();

        if (! $user->isSuperAdmin()) {
            $this->access->authorize($user, PageType::CLUB, $club->id, 'MANAGE_ACCESS');
        }

        AuditLogger::log($user, 'CLUB_DELETED', 'CLUB', $club->id, ['name' => $club->name], $request);

        $club->delete();

        return response()->json(['success' => true, 'message' => 'Club supprimé.']);
    }
}
