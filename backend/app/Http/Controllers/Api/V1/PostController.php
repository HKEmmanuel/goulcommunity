<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\PageType;
use App\Enums\PostStatus;
use App\Enums\PostType;
use App\Http\Controllers\Controller;
use App\Http\Resources\ApiPresenter;
use App\Models\Club;
use App\Models\Institution;
use App\Models\Post;
use App\Models\ReadReceipt;
use App\Support\AuditLogger;
use App\Support\Ids;
use App\Support\MediaPayload;
use App\Support\PageAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Publications.
 *
 * Targeting rule: a publication belongs to exactly one page, and notifications
 * are generated for the subscribers of that page only. A club's post never
 * reaches the subscribers of its parent institution.
 */
class PostController extends Controller
{
    public function __construct(private readonly PageAccess $access) {}

    /**
     * GET /api/v1/posts?pageType=&pageId=&status=&per_page=
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = min((int) $request->integer('per_page', 20), 100);

        $query = Post::query()
            ->with([
                'author:id,firstName,lastName,avatar,username',
                'institution:id,name,slug,logo',
                'club:id,name,slug,logo',
            ]);

        // This endpoint is public, so no auth middleware runs. The bearer token
        // is still resolved when present, which lets the same URL serve both
        // anonymous visitors and authenticated managers.
        $user = auth('sanctum')->user();
        $resolvedType = null;
        $resolvedPageId = null;

        if ($pageType = $request->query('pageType')) {
            $resolvedType = PageType::from($pageType);
            $query->where('pageType', $resolvedType->value);

            if ($pageId = $request->query('pageId')) {
                $resolvedPageId = $pageId;
                $query->where($resolvedType === PageType::INSTITUTION ? 'institutionId' : 'clubId', $pageId);
            }
        }

        if ($request->query('type')) {
            $query->where('type', $request->query('type'));
        }

        // Free-text search on the article itself (public blog).
        if ($q = trim((string) $request->query('q'))) {
            $query->where(fn ($sub) => $sub
                ->where('title', 'ilike', "%{$q}%")
                ->orWhere('content', 'ilike', "%{$q}%"));
        }

        // `scope=manage` returns every status (drafts, withdrawn) so a manager can
        // work on their own publications.
        $manage = $request->query('scope') === 'manage';

        if ($manage) {
            if (! $user || ! $resolvedType || ! $resolvedPageId) {
                abort(403, 'Le périmètre de gestion exige une page et une session.');
            }

            $this->access->authorize($user, $resolvedType, $resolvedPageId, 'PUBLISH_POST');

            if ($status = $request->query('status')) {
                $query->where('status', $status);
            }
        } else {
            // Everything else is public: only published posts are visible, and
            // asking for another status is refused rather than silently ignored.
            $status = $request->query('status');

            if ($status && $status !== PostStatus::PUBLISHED->value) {
                if (! $user || ! $resolvedType || ! $resolvedPageId) {
                    abort(403, 'Cette vue exige une page et une session.');
                }

                $this->access->authorize($user, $resolvedType, $resolvedPageId, 'PUBLISH_POST');
            }

            $query->where('status', $status ?: PostStatus::PUBLISHED->value);
        }

        $posts = $query->orderByDesc('publishedAt')->orderByDesc('createdAt')->paginate($perPage);

        $readIds = $user
            ? ReadReceipt::query()->where('userId', $user->id)->pluck('postId')->flip()
            : collect();

        return response()->json([
            'posts' => $posts->getCollection()
                ->map(fn (Post $post) => ApiPresenter::post($post, $user ? $readIds->has($post->id) : null))
                ->all(),
            'total' => $posts->total(),
            'page' => $posts->currentPage(),
            'perPage' => $posts->perPage(),
        ]);
    }

    /**
     * GET /api/v1/posts/{id}
     */
    public function show(Request $request, string $id): JsonResponse
    {
        $post = Post::query()
            ->with([
                'author:id,firstName,lastName,avatar,username',
                'institution:id,name,slug,logo',
                'club:id,name,slug,logo',
            ])
            ->findOrFail($id);

        // Same reasoning as index(): the route is public, but a token may be
        // present and must be honoured for drafts and read receipts.
        $user = auth('sanctum')->user();

        if ($post->status !== PostStatus::PUBLISHED) {
            $canSeeDraft = $user && $this->access->can($user, $post->pageType, $post->pageId(), 'PUBLISH_POST');

            abort_unless($canSeeDraft, 404);
        }

        if ($user) {
            ReadReceipt::query()->firstOrCreate(
                ['userId' => $user->id, 'postId' => $post->id],
                ['id' => Ids::make(), 'readAt' => now()]
            );
        }

        return response()->json(['post' => ApiPresenter::post($post, $user ? true : null)]);
    }

    /**
     * POST /api/v1/posts
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'min:2', 'max:200'],
            'content' => ['required', 'string', 'min:2', 'max:50000'],
            'image' => ['nullable', 'string', 'max:500'],
            'media' => ['nullable', 'array'],
            'media.*.url' => ['required_with:media', 'string', 'max:500'],
            'media.*.type' => ['nullable', Rule::in(['image', 'video', 'file'])],
            'media.*.name' => ['nullable', 'string', 'max:255'],
            'media.*.size' => ['nullable', 'integer', 'min:0'],
            'pageType' => ['required', Rule::enum(PageType::class)],
            'pageId' => ['required', 'string', 'max:64'],
            'type' => ['nullable', Rule::enum(PostType::class)],
            'status' => ['nullable', Rule::enum(PostStatus::class)],
            'notifySubscribers' => ['nullable', 'boolean'],
        ]);

        $user = $request->user();
        $pageType = PageType::from($data['pageType']);
        $page = $this->resolvePage($pageType, $data['pageId']);

        $this->access->authorize($user, $pageType, $page->id, 'PUBLISH_POST');

        $type = PostType::from($data['type'] ?? PostType::NEWS->value);

        // Announcing something requires the dedicated permission.
        if ($type === PostType::ANNOUNCEMENT) {
            $this->access->authorize($user, $pageType, $page->id, 'SEND_ANNOUNCEMENT');
        }

        $status = PostStatus::from($data['status'] ?? PostStatus::PUBLISHED->value);
        $notify = (bool) ($data['notifySubscribers'] ?? true);

        $post = DB::transaction(function () use ($data, $user, $pageType, $page, $type, $status, $notify, $request) {
            $media = MediaPayload::clean($data['media'] ?? []);

            $post = Post::query()->create([
                'id' => Ids::make(),
                'title' => $data['title'],
                'content' => $data['content'],
                'image' => $data['image'] ?? null,
                'media' => $media ?: null,
                'authorId' => $user->id,
                'pageType' => $pageType,
                'institutionId' => $pageType === PageType::INSTITUTION ? $page->id : null,
                'clubId' => $pageType === PageType::CLUB ? $page->id : null,
                'type' => $type,
                'status' => $status,
                'notifySubscribers' => $notify,
                'publishedAt' => $status === PostStatus::PUBLISHED ? now() : null,
            ]);

            if ($status === PostStatus::PUBLISHED && $notify) {
                $this->notifySubscribers($post);
            }

            AuditLogger::log($user, 'POST_CREATED', 'POST', $post->id, [
                'pageType' => $pageType->value,
                'pageId' => $page->id,
                'title' => $post->title,
                'status' => $status->value,
            ], $request);

            return $post;
        });

        return response()->json([
            'post' => ApiPresenter::post($post->load(['author:id,firstName,lastName,avatar,username', 'institution:id,name,slug,logo', 'club:id,name,slug,logo'])),
        ], 201);
    }

    /**
     * PATCH /api/v1/posts/{id}
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $post = Post::query()->findOrFail($id);
        $user = $request->user();

        $canPublish = $this->access->can($user, $post->pageType, $post->pageId(), 'PUBLISH_POST');

        // The author may edit their own draft; publishing on the page requires
        // an actual permission.
        if ($post->authorId !== $user->id && ! $canPublish) {
            abort(403, 'Permission refusée.');
        }

        $data = $request->validate([
            'title' => ['sometimes', 'string', 'min:2', 'max:200'],
            'content' => ['sometimes', 'string', 'min:2', 'max:50000'],
            'image' => ['sometimes', 'nullable', 'string', 'max:500'],
            'media' => ['sometimes', 'nullable', 'array'],
            'type' => ['sometimes', Rule::enum(PostType::class)],
            'status' => ['sometimes', Rule::enum(PostStatus::class)],
            'notifySubscribers' => ['sometimes', 'boolean'],
        ]);

        if (isset($data['type']) && $data['type'] === PostType::ANNOUNCEMENT->value) {
            $this->access->authorize($user, $post->pageType, $post->pageId(), 'SEND_ANNOUNCEMENT');
        }

        $wasPublished = $post->status === PostStatus::PUBLISHED;

        $post = DB::transaction(function () use ($post, $data, $wasPublished, $request, $user) {
            if (array_key_exists('media', $data)) {
                $media = MediaPayload::clean($data['media'] ?? []);
                $post->media = $media ?: null;
            }

            foreach (['title', 'content', 'image', 'type', 'notifySubscribers'] as $field) {
                if (array_key_exists($field, $data)) {
                    $post->{$field} = $data[$field];
                }
            }

            if (array_key_exists('status', $data)) {
                $post->status = PostStatus::from($data['status']);
            }

            $nowPublished = $post->status === PostStatus::PUBLISHED;

            if ($nowPublished && ! $post->publishedAt) {
                $post->publishedAt = now();
            }

            $post->save();

            // Notify only on the draft → published transition, never twice.
            if (! $wasPublished && $nowPublished && $post->notifySubscribers) {
                $this->notifySubscribers($post);
            }

            AuditLogger::log($user, 'POST_UPDATED', 'POST', $post->id, ['status' => $post->status->value], $request);

            return $post;
        });

        return response()->json([
            'post' => ApiPresenter::post($post->refresh()->load(['author:id,firstName,lastName,avatar,username', 'institution:id,name,slug,logo', 'club:id,name,slug,logo'])),
            'message' => 'Publication mise à jour avec succès',
        ]);
    }

    /**
     * DELETE /api/v1/posts/{id}
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $post = Post::query()->findOrFail($id);
        $user = $request->user();

        $isAuthor = $post->authorId === $user->id;
        $canModerate = $this->access->can($user, $post->pageType, $post->pageId(), 'MODERATE')
            || $this->access->can($user, $post->pageType, $post->pageId(), 'PUBLISH_POST');

        abort_unless($isAuthor || $canModerate, 403, 'Permission refusée pour supprimer cette publication.');

        AuditLogger::log($user, 'POST_DELETED', 'POST', $post->id, ['title' => $post->title], $request);

        // notifications and read_receipts are removed by the foreign keys.
        $post->delete();

        return response()->json(['success' => true, 'message' => 'Publication supprimée avec succès']);
    }

    // ── Internals ───────────────────────────────────────────────────────────

    private function resolvePage(PageType $type, string $idOrSlug): Institution|Club
    {
        $page = $type === PageType::INSTITUTION
            ? Institution::query()->where(fn ($q) => $q->where('id', $idOrSlug)->orWhere('slug', $idOrSlug))->first()
            : Club::query()->where(fn ($q) => $q->where('id', $idOrSlug)->orWhere('slug', $idOrSlug))->first();

        if (! $page) {
            throw ValidationException::withMessages(['pageId' => ['Page introuvable.']]);
        }

        return $page;
    }

    /**
     * Create one notification per subscriber of the post's own page.
     */
    private function notifySubscribers(Post $post): void
    {
        $subscriberIds = \App\Models\Subscription::query()
            ->where('pageType', $post->pageType->value)
            ->where(
                $post->pageType === PageType::INSTITUTION ? 'institutionId' : 'clubId',
                $post->pageId()
            )
            ->where('userId', '!=', $post->authorId)
            ->pluck('userId');

        if ($subscriberIds->isEmpty()) {
            return;
        }

        $type = match ($post->type) {
            PostType::ANNOUNCEMENT => 'ANNOUNCEMENT',
            PostType::EVENT => 'EVENT',
            default => 'NEW_POST',
        };

        $now = now();
        $rows = $subscriberIds->map(fn ($userId) => [
            'id' => Ids::make(),
            'userId' => $userId,
            'postId' => $post->id,
            'type' => $type,
            'createdAt' => $now,
        ])->all();

        // The (userId, postId) unique index keeps this idempotent.
        \App\Models\Notification::query()->insertOrIgnore($rows);

        // Push FCM : l'application ouvre la publication à partir de ces données.
        \App\Services\PushSender::sendToUsers(
            $subscriberIds->all(),
            [
                'postId' => $post->id,
                'pageType' => $post->pageType->value,
                'pageId' => $post->pageId(),
            ],
            (string) $post->title,
            substr((string) $post->content, 0, 140),
        );
    }
}
