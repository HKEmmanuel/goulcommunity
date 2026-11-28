<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\AffiliationStatus;
use App\Enums\PageType;
use App\Enums\VerificationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ApiPresenter;
use App\Models\Club;
use App\Models\ClubAffiliationRequest;
use App\Support\AuditLogger;
use App\Support\Ids;
use App\Support\PageAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Club affiliations.
 *
 * A club can request to be attached to a parent club or an institution. The
 * request only takes effect once an authorised manager of the *target* page
 * accepts it — the requesting club cannot attach itself unilaterally.
 */
class ClubAffiliationController extends Controller
{
    public function __construct(private readonly PageAccess $access) {}

    /**
     * GET /api/v1/clubs/{id}/affiliations
     */
    public function index(Request $request, string $id): JsonResponse
    {
        $club = Club::query()->findOrFail($id);

        $this->access->authorize($request->user(), PageType::CLUB, $club->id, 'MANAGE_INFO');

        $outgoing = ClubAffiliationRequest::query()
            ->where('sourceClubId', $club->id)
            ->with(['targetClub:id,name,slug,logo', 'requestedBy:id,firstName,lastName'])
            ->orderByDesc('createdAt')
            ->get();

        $incoming = ClubAffiliationRequest::query()
            ->where('targetType', PageType::CLUB->value)
            ->where('targetClubId', $club->id)
            ->where('status', AffiliationStatus::PENDING)
            ->with(['sourceClub:id,name,slug,logo,description', 'requestedBy:id,firstName,lastName'])
            ->orderByDesc('createdAt')
            ->get();

        return response()->json([
            'outgoingAffiliations' => $outgoing->map(fn ($r) => ApiPresenter::affiliation($r))->all(),
            'incomingAffiliations' => $incoming->map(fn ($r) => ApiPresenter::affiliation($r))->all(),
            'parentClub' => $club->parentClub?->only(['id', 'name', 'slug', 'logo']),
            'institution' => $club->institution?->only(['id', 'name', 'slug', 'logo']),
        ]);
    }

    /**
     * GET /api/v1/institutions/{id}/affiliations
     *
     * Clubs asking to be attached to this institution. Requires the
     * VALIDATE_AFFILIATION permission on the institution itself.
     */
    public function institutionIndex(Request $request, string $id): JsonResponse
    {
        $institution = \App\Models\Institution::query()->findOrFail($id);

        $this->access->authorize($request->user(), PageType::INSTITUTION, $institution->id, 'VALIDATE_AFFILIATION');

        $pending = ClubAffiliationRequest::query()
            ->where('targetType', PageType::INSTITUTION->value)
            ->where('targetInstitutionId', $institution->id)
            ->where('status', AffiliationStatus::PENDING)
            ->with(['sourceClub:id,name,slug,logo,description', 'requestedBy:id,firstName,lastName'])
            ->orderByDesc('createdAt')
            ->get();

        return response()->json([
            'pendingAffiliations' => $pending->map(fn ($r) => ApiPresenter::affiliation($r))->all(),
        ]);
    }

    /**
     * POST /api/v1/clubs/{id}/affiliations  { targetType, targetId, message }
     */
    public function store(Request $request, string $id): JsonResponse
    {
        $club = Club::query()->findOrFail($id);

        $this->access->authorize($request->user(), PageType::CLUB, $club->id, 'MANAGE_INFO');

        $data = $request->validate([
            'targetType' => ['required', Rule::enum(PageType::class)],
            'targetId' => ['required', 'string', 'max:64'],
            'message' => ['nullable', 'string', 'max:1000'],
        ]);

        $targetType = PageType::from($data['targetType']);
        $target = $this->access->resolvePage($targetType, $data['targetId']);

        if (! $target) {
            return response()->json(['message' => 'Page cible introuvable.'], 404);
        }

        if ($target->id === $club->id) {
            return response()->json(['message' => 'Un club ne peut pas s\'affilier à lui-même.'], 422);
        }

        $alreadyPending = ClubAffiliationRequest::query()
            ->where('sourceClubId', $club->id)
            ->where('status', AffiliationStatus::PENDING)
            ->where($targetType === PageType::CLUB ? 'targetClubId' : 'targetInstitutionId', $target->id)
            ->exists();

        if ($alreadyPending) {
            return response()->json(['message' => 'Une demande est déjà en attente pour cette page.'], 409);
        }

        $affiliation = ClubAffiliationRequest::query()->create([
            'id' => Ids::make(),
            'sourceClubId' => $club->id,
            'targetType' => $targetType,
            'targetClubId' => $targetType === PageType::CLUB ? $target->id : null,
            'targetInstitutionId' => $targetType === PageType::INSTITUTION ? $target->id : null,
            'requestedById' => $request->user()->id,
            'status' => AffiliationStatus::PENDING,
            'message' => $data['message'] ?? null,
        ]);

        AuditLogger::log($request->user(), 'AFFILIATION_REQUESTED', 'CLUB', $club->id, [
            'targetType' => $targetType->value,
            'targetId' => $target->id,
        ], $request);

        return response()->json([
            'affiliation' => ApiPresenter::affiliation($affiliation->load('sourceClub:id,name,slug,logo,description')),
            'message' => 'Demande envoyée.',
        ], 201);
    }

    /**
     * PATCH /api/v1/clubs/{id}/affiliations/{affiliationId}  { status, responseNote }
     */
    public function update(Request $request, string $id, string $affiliationId): JsonResponse
    {
        $club = Club::query()->findOrFail($id);

        $affiliation = ClubAffiliationRequest::query()
            ->where('sourceClubId', $club->id)
            ->findOrFail($affiliationId);

        $data = $request->validate([
            'status' => ['required', Rule::in([AffiliationStatus::ACCEPTED->value, AffiliationStatus::REJECTED->value])],
            'responseNote' => ['nullable', 'string', 'max:1000'],
        ]);

        // Only the target page may accept or reject.
        $targetType = $affiliation->targetType;
        $targetId = $targetType === PageType::CLUB ? $affiliation->targetClubId : $affiliation->targetInstitutionId;

        $this->access->authorize($request->user(), $targetType, (string) $targetId, 'VALIDATE_AFFILIATION');

        $status = AffiliationStatus::from($data['status']);

        DB::transaction(function () use ($affiliation, $status, $data, $request, $club, $targetType) {
            $affiliation->status = $status;
            $affiliation->responseNote = $data['responseNote'] ?? null;
            $affiliation->save();

            if ($status === AffiliationStatus::ACCEPTED) {
                if ($targetType === PageType::CLUB) {
                    $club->parentClubId = $affiliation->targetClubId;
                } else {
                    $club->institutionId = $affiliation->targetInstitutionId;
                }

                $club->save();
            }

            AuditLogger::log($request->user(), 'AFFILIATION_'.strtoupper($status->value), 'CLUB', $club->id, [
                'affiliationId' => $affiliation->id,
            ], $request);
        });

        return response()->json([
            'affiliation' => ApiPresenter::affiliation($affiliation->refresh()),
            'message' => $status === AffiliationStatus::ACCEPTED ? 'Demande acceptée.' : 'Demande refusée.',
        ]);
    }

    /**
     * DELETE /api/v1/clubs/{id}/affiliations/{affiliationId}
     */
    public function destroy(Request $request, string $id, string $affiliationId): JsonResponse
    {
        $club = Club::query()->findOrFail($id);

        $this->access->authorize($request->user(), PageType::CLUB, $club->id, 'MANAGE_INFO');

        $affiliation = ClubAffiliationRequest::query()
            ->where('sourceClubId', $club->id)
            ->findOrFail($affiliationId);

        if ($affiliation->status !== AffiliationStatus::PENDING) {
            return response()->json(['message' => 'Seules les demandes en attente peuvent être annulées.'], 422);
        }

        $affiliation->status = AffiliationStatus::CANCELLED;
        $affiliation->save();

        return response()->json(['success' => true, 'message' => 'Demande annulée.']);
    }
}
