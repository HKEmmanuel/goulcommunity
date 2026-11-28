<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\PageType;
use App\Http\Controllers\Controller;
use App\Http\Resources\ApiPresenter;
use App\Models\Club;
use App\Models\Institution;
use App\Models\Subscription;
use App\Support\Ids;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Independent subscriptions.
 *
 * Following an institution and following one of its clubs are two unrelated
 * operations. This controller never fans a subscription out to related pages.
 */
class SubscriptionController extends Controller
{
    /**
     * GET /api/v1/subscriptions
     */
    public function index(Request $request): JsonResponse
    {
        $subscriptions = Subscription::query()
            ->where('userId', $request->user()->id)
            ->with([
                'institution:id,name,slug,logo,city,verificationStatus',
                'club:id,name,slug,logo,institutionId',
                'club.institution:id,name',
            ])
            ->orderByDesc('createdAt')
            ->get();

        return response()->json([
            'subscriptions' => $subscriptions->map(fn (Subscription $s) => ApiPresenter::subscription($s))->all(),
        ]);
    }

    /**
     * POST /api/v1/subscriptions  { pageType, pageId }
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'pageType' => ['required', Rule::enum(PageType::class)],
            'pageId' => ['required', 'string', 'max:64'],
        ]);

        $pageType = PageType::from($data['pageType']);
        $pageId = $data['pageId'];

        $page = $pageType === PageType::INSTITUTION
            ? Institution::query()->find($pageId)
            : Club::query()->find($pageId);

        if (! $page || ! $page->isActive) {
            return response()->json(['message' => 'Page introuvable ou inactive.'], 404);
        }

        $lookup = [
            'userId' => $request->user()->id,
            'pageType' => $pageType->value,
            $pageType === PageType::INSTITUTION ? 'institutionId' : 'clubId' => $pageId,
        ];

        try {
            $subscription = DB::transaction(function () use ($lookup, $pageType, $pageId) {
                $existing = Subscription::query()->where($lookup)->first();

                if ($existing) {
                    return $existing;
                }

                $subscription = Subscription::query()->create($lookup + ['id' => Ids::make()]);

                // Keep the denormalised counter in step with reality.
                $pageType === PageType::INSTITUTION
                    ? Institution::query()->whereKey($pageId)->increment('subscriberCount')
                    : Club::query()->whereKey($pageId)->increment('subscriberCount');

                return $subscription;
            });
        } catch (UniqueConstraintViolationException) {
            // Concurrent double-click: the unique index already did its job.
            $subscription = Subscription::query()->where($lookup)->firstOrFail();
        }

        $wasAlreadySubscribed = ! $subscription->wasRecentlyCreated;

        $subscription->load([
            'institution:id,name,slug,logo,city,verificationStatus',
            'club:id,name,slug,logo,institutionId',
            'club.institution:id,name',
        ]);

        return response()->json([
            'subscription' => ApiPresenter::subscription($subscription),
            'message' => $wasAlreadySubscribed ? 'Déjà abonné' : 'Abonnement effectué',
        ], $wasAlreadySubscribed ? 200 : 201);
    }

    /**
     * DELETE /api/v1/subscriptions?pageType=…&pageId=…
     */
    public function destroy(Request $request): JsonResponse
    {
        $data = $request->validate([
            'pageType' => ['required', Rule::enum(PageType::class)],
            'pageId' => ['required', 'string', 'max:64'],
        ]);

        $pageType = PageType::from($data['pageType']);
        $pageId = $data['pageId'];

        $deleted = DB::transaction(function () use ($request, $pageType, $pageId) {
            $subscription = Subscription::query()
                ->where('userId', $request->user()->id)
                ->where('pageType', $pageType->value)
                ->where($pageType === PageType::INSTITUTION ? 'institutionId' : 'clubId', $pageId)
                ->first();

            if (! $subscription) {
                return false;
            }

            $subscription->delete();

            $pageType === PageType::INSTITUTION
                ? Institution::query()->whereKey($pageId)->where('subscriberCount', '>', 0)->decrement('subscriberCount')
                : Club::query()->whereKey($pageId)->where('subscriberCount', '>', 0)->decrement('subscriberCount');

            return true;
        });

        if (! $deleted) {
            return response()->json(['message' => 'Abonnement introuvable.'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Désabonnement effectué']);
    }
}
