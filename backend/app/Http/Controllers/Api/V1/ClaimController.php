<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Enums\ClaimStatus;
use App\Enums\PageType;
use App\Enums\UserRole;
use App\Models\Club;
use App\Models\Institution;
use App\Models\PageClaim;
use App\Models\Role;
use App\Models\User;
use App\Models\UserPageRole;
use App\Support\Ids;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Revendication de page.
 *
 * Un utilisateur ne choisit jamais son rôle à l'inscription : il déclare
 * représenter une page, un administrateur vérifie, puis le rôle de page est
 * accordé. C'est ce qui empêche n'importe qui de s'emparer d'une université.
 */
class ClaimController extends Controller
{
    /** POST /claims — déposer une demande. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'pageType' => ['required', Rule::in([PageType::CLUB->value, PageType::INSTITUTION->value])],
            'pageId' => ['required', 'string', 'max:40'],
            'requestedRole' => ['required', 'string', 'exists:roles,key'],
            'jobTitle' => ['nullable', 'string', 'max:120'],
            'motivation' => ['nullable', 'string', 'max:2000'],
            'proofUrl' => ['nullable', 'string', 'max:500'],
        ]);

        $user = $request->user();

        $pageExists = $data['pageType'] === PageType::CLUB->value
            ? Club::query()->whereKey($data['pageId'])->exists()
            : Institution::query()->whereKey($data['pageId'])->exists();

        if (! $pageExists) {
            return response()->json(['message' => 'Page introuvable.'], 404);
        }

        $pending = PageClaim::query()
            ->where('userId', $user->id)
            ->where('pageType', $data['pageType'])
            ->where('pageId', $data['pageId'])
            ->where('status', ClaimStatus::PENDING)
            ->exists();

        if ($pending) {
            return response()->json([
                'message' => 'Une demande est déjà en cours pour cette page.',
            ], 409);
        }

        $claim = PageClaim::query()->create([
            'id' => Ids::make(),
            'userId' => $user->id,
            'pageType' => $data['pageType'],
            'pageId' => $data['pageId'],
            'requestedRole' => $data['requestedRole'],
            'jobTitle' => $data['jobTitle'] ?? null,
            'motivation' => $data['motivation'] ?? null,
            'proofUrl' => $data['proofUrl'] ?? null,
            'status' => ClaimStatus::PENDING,
        ]);

        return response()->json(['claim' => $this->present($claim)], 201);
    }

    /** GET /claims/mine — mes demandes. */
    public function mine(Request $request): JsonResponse
    {
        $claims = PageClaim::query()
            ->where('userId', $request->user()->id)
            ->orderByDesc('createdAt')
            ->get();

        return response()->json([
            'claims' => $claims->map(fn (PageClaim $claim) => $this->present($claim))->all(),
        ]);
    }

    /** GET /admin/claims — file de validation. */
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', ClaimStatus::PENDING->value);

        $claims = PageClaim::query()
            ->when($status !== 'ALL', fn ($query) => $query->where('status', $status))
            ->orderBy('createdAt')
            ->limit(200)
            ->get();

        return response()->json([
            'claims' => $claims->map(fn (PageClaim $claim) => $this->present($claim, true))->all(),
        ]);
    }

    /** PATCH /admin/claims/{id} — approuver ou refuser. */
    public function review(Request $request, string $id): JsonResponse
    {
        $claim = PageClaim::query()->findOrFail($id);

        $data = $request->validate([
            'decision' => ['required', Rule::in([ClaimStatus::APPROVED->value, ClaimStatus::REJECTED->value])],
            'rejectionReason' => ['nullable', 'string', 'max:500'],
        ]);

        if ($claim->status !== ClaimStatus::PENDING) {
            return response()->json(['message' => 'Cette demande a déjà été traitée.'], 422);
        }

        $reviewer = $request->user();

        if ($data['decision'] === ClaimStatus::REJECTED->value) {
            $claim->fill([
                'status' => ClaimStatus::REJECTED,
                'reviewedById' => $reviewer->id,
                'reviewedAt' => now(),
                'rejectionReason' => $data['rejectionReason'] ?? null,
            ])->save();

            return response()->json(['claim' => $this->present($claim, true)]);
        }

        $role = Role::query()->where('key', $claim->requestedRole)->firstOrFail();

        DB::transaction(function () use ($claim, $role, $reviewer): void {
            $type = $claim->pageType;

            $assignment = UserPageRole::query()
                ->where('userId', $claim->userId)
                ->where('pageType', $type)
                ->where($type === PageType::INSTITUTION->value ? 'institutionId' : 'clubId', $claim->pageId)
                ->first();

            $payload = [
                'roleId' => $role->id,
                'pageType' => $type,
                'institutionId' => $type === PageType::INSTITUTION->value ? $claim->pageId : null,
                'clubId' => $type === PageType::CLUB->value ? $claim->pageId : null,
                'isActive' => true,
                'acceptedAt' => now(),
                'invitedById' => $reviewer->id,
            ];

            if ($assignment) {
                $assignment->fill($payload)->save();
            } else {
                UserPageRole::query()->create(['id' => Ids::make(), 'userId' => $claim->userId] + $payload);
            }

            $claim->fill([
                'status' => ClaimStatus::APPROVED,
                'reviewedById' => $reviewer->id,
                'reviewedAt' => now(),
            ])->save();

            // Le rôle système suit, mais ne rétrograde jamais un privilège existant.
            $user = User::query()->find($claim->userId);

            if ($user && in_array($user->systemRole, [UserRole::USER, UserRole::STUDENT], true)) {
                $user->systemRole = $type === PageType::CLUB->value
                    ? UserRole::CLUB_LEADER
                    : UserRole::INSTITUTION_ADMIN;
                $user->save();
            }
        });

        return response()->json(['claim' => $this->present($claim->fresh(), true)]);
    }

    /** @return array<string, mixed> */
    private function present(PageClaim $claim, bool $withRequester = false): array
    {
        $page = $claim->pageType === PageType::CLUB->value
            ? Club::query()->select('id', 'name', 'slug')->find($claim->pageId)
            : Institution::query()->select('id', 'name', 'slug')->find($claim->pageId);

        $payload = [
            'id' => $claim->id,
            'pageType' => $claim->pageType,
            'pageId' => $claim->pageId,
            'pageName' => $page?->name,
            'pageSlug' => $page?->slug,
            'requestedRole' => $claim->requestedRole,
            'jobTitle' => $claim->jobTitle,
            'motivation' => $claim->motivation,
            'proofUrl' => $claim->proofUrl,
            'status' => $claim->status->value,
            'rejectionReason' => $claim->rejectionReason,
            'reviewedAt' => $claim->reviewedAt?->toIso8601String(),
            'createdAt' => $claim->createdAt?->toIso8601String(),
        ];

        if ($withRequester) {
            $payload['requester'] = [
                'id' => $claim->user?->id,
                'fullName' => trim(($claim->user?->firstName ?? '').' '.($claim->user?->lastName ?? '')),
                'email' => $claim->user?->email,
                'username' => $claim->user?->username,
            ];
        }

        return $payload;
    }
}
