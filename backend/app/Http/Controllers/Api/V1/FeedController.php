<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\PageType;
use App\Enums\PostStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ApiPresenter;
use App\Models\Post;
use App\Models\ReadReceipt;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Personalised feed.
 *
 * Only publications of pages the user explicitly follows are returned. A user
 * subscribed to an institution does not see its clubs' publications, and vice
 * versa.
 */
class FeedController extends Controller
{
    /**
     * GET /api/v1/feed?filter=unread|all&page=1&per_page=20
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $perPage = min((int) $request->integer('per_page', 20), 50);

        $subscriptions = $user->subscriptions()->get();

        $institutionIds = $subscriptions
            ->where('pageType', PageType::INSTITUTION)
            ->pluck('institutionId')
            ->filter()
            ->values()
            ->all();

        $clubIds = $subscriptions
            ->where('pageType', PageType::CLUB)
            ->pluck('clubId')
            ->filter()
            ->values()
            ->all();

        if ($institutionIds === [] && $clubIds === []) {
            return response()->json(['posts' => [], 'total' => 0, 'page' => 1, 'perPage' => $perPage]);
        }

        $query = Post::query()
            ->with([
                'author:id,firstName,lastName,avatar,username',
                'institution:id,name,slug,logo',
                'club:id,name,slug,logo',
            ])
            ->where('status', PostStatus::PUBLISHED)
            ->where(function ($q) use ($institutionIds, $clubIds) {
                if ($institutionIds !== []) {
                    $q->orWhere(fn ($sub) => $sub
                        ->where('pageType', PageType::INSTITUTION->value)
                        ->whereIn('institutionId', $institutionIds));
                }

                if ($clubIds !== []) {
                    $q->orWhere(fn ($sub) => $sub
                        ->where('pageType', PageType::CLUB->value)
                        ->whereIn('clubId', $clubIds));
                }
            })
            ->orderByDesc('publishedAt');

        $readPostIds = ReadReceipt::query()
            ->where('userId', $user->id)
            ->pluck('postId')
            ->flip();

        // "unread" filtering happens on ids so pagination stays correct.
        if ($request->query('filter') === 'unread') {
            $query->whereNotIn('id', $readPostIds->keys()->all() ?: ['__none__']);
        }

        $posts = $query->paginate($perPage);

        return response()->json([
            'posts' => $posts->getCollection()
                ->map(fn (Post $post) => ApiPresenter::post($post, $readPostIds->has($post->id)))
                ->all(),
            'total' => $posts->total(),
            'page' => $posts->currentPage(),
            'perPage' => $posts->perPage(),
        ]);
    }
}
