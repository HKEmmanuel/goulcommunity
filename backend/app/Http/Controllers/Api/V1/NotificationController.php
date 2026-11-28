<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ApiPresenter;
use App\Models\Notification;
use App\Models\ReadReceipt;
use App\Support\Ids;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Internal notifications.
 *
 * Read state is strictly per user: marking a notification as read creates a
 * ReadReceipt for that user only.
 */
class NotificationController extends Controller
{
    /**
     * GET /api/v1/notifications
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $notifications = Notification::query()
            ->where('userId', $user->id)
            ->with([
                'post.author:id,firstName,lastName,avatar,username',
                'post.institution:id,name,slug,logo',
                'post.club:id,name,slug,logo',
            ])
            ->orderByDesc('createdAt')
            ->limit(min((int) $request->integer('limit', 50), 100))
            ->get();

        $readIds = ReadReceipt::query()
            ->where('userId', $user->id)
            ->whereIn('postId', $notifications->pluck('postId'))
            ->pluck('postId')
            ->flip();

        return response()->json([
            'notifications' => $notifications
                ->map(fn (Notification $notification) => ApiPresenter::notification($notification, $readIds->has($notification->postId)))
                ->all(),
        ]);
    }

    /**
     * GET /api/v1/notifications/count
     */
    public function count(Request $request): JsonResponse
    {
        $user = $request->user();

        $unread = Notification::query()
            ->where('userId', $user->id)
            ->whereNotExists(function ($query) use ($user) {
                $query->selectRaw('1')
                    ->from('read_receipts')
                    ->whereColumn('read_receipts.postId', 'notifications.postId')
                    ->where('read_receipts.userId', $user->id);
            })
            ->count();

        return response()->json(['count' => $unread]);
    }

    /**
     * POST /api/v1/notifications/read  { postId } | { markAll: true }
     */
    public function markRead(Request $request): JsonResponse
    {
        $data = $request->validate([
            'postId' => ['required_without:markAll', 'nullable', 'string', 'max:64', Rule::exists('posts', 'id')],
            'markAll' => ['required_without:postId', 'nullable', 'boolean'],
        ]);

        $user = $request->user();

        if (! empty($data['markAll'])) {
            $postIds = Notification::query()
                ->where('userId', $user->id)
                ->pluck('postId')
                ->unique()
                ->values();

            $existing = ReadReceipt::query()
                ->where('userId', $user->id)
                ->whereIn('postId', $postIds)
                ->pluck('postId')
                ->flip();

            $rows = $postIds
                ->reject(fn ($postId) => $existing->has($postId))
                ->map(fn ($postId) => [
                    'id' => Ids::make(),
                    'userId' => $user->id,
                    'postId' => $postId,
                    'readAt' => now(),
                ])
                ->values()
                ->all();

            if ($rows !== []) {
                ReadReceipt::query()->insert($rows);
            }

            return response()->json(['success' => true, 'count' => count($rows)]);
        }

        $exists = ReadReceipt::query()
            ->where('userId', $user->id)
            ->where('postId', $data['postId'])
            ->exists();

        if (! $exists) {
            ReadReceipt::query()->create([
                'id' => Ids::make(),
                'userId' => $user->id,
                'postId' => $data['postId'],
                'readAt' => now(),
            ]);
        }

        return response()->json(['success' => true]);
    }
}
