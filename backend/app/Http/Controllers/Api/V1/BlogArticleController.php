<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\PostStatus;
use App\Http\Controllers\Controller;
use App\Models\BlogArticle;
use App\Support\Ids;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Blog éditorial.
 *
 * Lecture publique : `index`, `categories`, `show`.
 * Rédaction : `adminIndex`, `store`, `update`, `destroy` (super-administrateur).
 */
class BlogArticleController extends Controller
{
    /** GET /blog-articles */
    public function index(Request $request): JsonResponse
    {
        $query = BlogArticle::query()
            ->with('author:id,firstName,lastName,avatar')
            ->published();

        if ($q = trim((string) $request->query('q'))) {
            $query->where(fn ($sub) => $sub
                ->where('title', 'ilike', "%{$q}%")
                ->orWhere('excerpt', 'ilike', "%{$q}%")
                ->orWhere('content', 'ilike', "%{$q}%"));
        }

        if ($category = trim((string) $request->query('category'))) {
            $query->where('category', $category);
        }

        $perPage = min(max((int) $request->integer('per_page', 12), 1), 50);
        $page = max((int) $request->integer('page', 1), 1);

        $total = (clone $query)->count();
        $articles = $query
            ->orderByDesc('publishedAt')
            ->orderByDesc('createdAt')
            ->forPage($page, $perPage)
            ->get();

        return response()->json([
            'articles' => $articles->map(fn (BlogArticle $article) => $this->present($article, false))->all(),
            'total' => $total,
            'page' => $page,
            'perPage' => $perPage,
            'lastPage' => max(1, (int) ceil($total / $perPage)),
        ]);
    }

    /** GET /blog-articles/categories */
    public function categories(): JsonResponse
    {
        $categories = BlogArticle::query()
            ->published()
            ->whereNotNull('category')
            ->where('category', '!=', '')
            ->selectRaw('category, count(*) as count')
            ->groupBy('category')
            ->orderByDesc('count')
            ->get()
            ->map(fn ($row) => ['name' => $row->category, 'count' => (int) $row->count])
            ->all();

        return response()->json(['categories' => $categories]);
    }

    /** GET /blog-articles/{slug} */
    public function show(string $slug): JsonResponse
    {
        $article = BlogArticle::query()
            ->with('author:id,firstName,lastName,avatar')
            ->where('slug', $slug)
            ->first();

        if ($article === null) {
            return response()->json(['message' => 'Article introuvable.'], 404);
        }

        $isPublished = $article->status === PostStatus::PUBLISHED
            && $article->publishedAt !== null
            && $article->publishedAt->isPast();

        // A draft stays invisible, even to a direct URL, unless its author or an
        // administrator is reading it (preview).
        if (! $isPublished) {
            $viewer = request()->user();
            $allowed = $viewer !== null
                && ($viewer->id === $article->authorId || $viewer->isSuperAdmin());

            if (! $allowed) {
                return response()->json(['message' => 'Article introuvable.'], 404);
            }
        }

        if ($isPublished) {
            BlogArticle::query()->whereKey($article->id)->increment('viewCount');
            $article->viewCount++;
        }

        return response()->json(['article' => $this->present($article, true)]);
    }

    /** GET /admin/blog-articles */
    public function adminIndex(Request $request): JsonResponse
    {
        $query = BlogArticle::query()->with('author:id,firstName,lastName,avatar');

        if ($q = trim((string) $request->query('q'))) {
            $query->where(fn ($sub) => $sub
                ->where('title', 'ilike', "%{$q}%")
                ->orWhere('content', 'ilike', "%{$q}%"));
        }

        if ($status = trim((string) $request->query('status'))) {
            $query->where('status', $status);
        }

        $perPage = min(max((int) $request->integer('per_page', 20), 1), 100);
        $page = max((int) $request->integer('page', 1), 1);
        $total = (clone $query)->count();

        $drafts = (clone $query)->where('status', PostStatus::DRAFT)->count();
        $publishedCount = (clone $query)->where('status', PostStatus::PUBLISHED)->count();

        $articles = $query
            ->orderByDesc('createdAt')
            ->forPage($page, $perPage)
            ->get();

        return response()->json([
            'articles' => $articles->map(fn (BlogArticle $article) => $this->present($article, true))->all(),
            'total' => $total,
            'page' => $page,
            'perPage' => $perPage,
            'lastPage' => max(1, (int) ceil($total / $perPage)),
            'stats' => ['drafts' => $drafts, 'published' => $publishedCount, 'total' => $total],
        ]);
    }

    /** GET /admin/blog-articles/{id} */
    public function adminShow(string $id): JsonResponse
    {
        $article = BlogArticle::query()
            ->with('author:id,firstName,lastName,avatar')
            ->find($id);

        if ($article === null) {
            return response()->json(['message' => 'Article introuvable.'], 404);
        }

        return response()->json(['article' => $this->present($article, true)]);
    }

    /** POST /admin/blog-articles */
    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request, true);

        $article = BlogArticle::query()->create([
            'id' => Ids::make(),
            'slug' => $this->uniqueSlug($data['slug'] ?? $data['title']),
            'title' => $data['title'],
            'excerpt' => $this->excerpt($data),
            'content' => $data['content'],
            'coverImage' => $data['coverImage'] ?? null,
            'category' => $data['category'] ?? null,
            'tags' => $data['tags'] ?? null,
            'status' => $data['status'] ?? PostStatus::DRAFT->value,
            'authorId' => $request->user()->id,
            'publishedAt' => ($data['status'] ?? null) === PostStatus::PUBLISHED->value
                ? ($data['publishedAt'] ?? now())
                : ($data['publishedAt'] ?? null),
            'viewCount' => 0,
        ]);

        return response()->json(['article' => $this->present($article->refresh(), true)], 201);
    }

    /** PATCH /admin/blog-articles/{id} */
    public function update(Request $request, string $id): JsonResponse
    {
        $article = BlogArticle::query()->find($id);

        if ($article === null) {
            return response()->json(['message' => 'Article introuvable.'], 404);
        }

        $data = $this->validated($request, false);

        if (isset($data['slug']) && $data['slug'] !== $article->slug) {
            $data['slug'] = $this->uniqueSlug($data['slug'], $article->id);
        }

        if (array_key_exists('excerpt', $data) && ($data['excerpt'] === null || $data['excerpt'] === '')) {
            unset($data['excerpt']);
        }

        // Publishing without an explicit date stamps "now"; unpublishing keeps the
        // article out of every public query thanks to the status check.
        if (($data['status'] ?? null) === PostStatus::PUBLISHED->value && $article->publishedAt === null) {
            $data['publishedAt'] = $data['publishedAt'] ?? now();
        }

        if (($data['status'] ?? null) === PostStatus::DRAFT->value) {
            $data['publishedAt'] = null;
        }

        $article->fill($data)->save();

        return response()->json(['article' => $this->present($article->refresh(), true)]);
    }

    /** DELETE /admin/blog-articles/{id} */
    public function destroy(string $id): JsonResponse
    {
        $article = BlogArticle::query()->find($id);

        if ($article === null) {
            return response()->json(['message' => 'Article introuvable.'], 404);
        }

        $article->delete();

        return response()->json(['success' => true]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, bool $creating): array
    {
        $required = $creating ? 'required' : 'sometimes';

        return $request->validate([
            'title' => [$required, 'string', 'min:3', 'max:220'],
            'slug' => ['nullable', 'string', 'max:200'],
            'excerpt' => ['nullable', 'string', 'max:400'],
            'content' => [$required, 'string', 'min:10'],
            'coverImage' => ['nullable', 'string', 'max:500'],
            'category' => ['nullable', 'string', 'max:60'],
            'tags' => ['nullable', 'array', 'max:10'],
            'tags.*' => ['string', 'max:40'],
            'status' => ['nullable', 'in:DRAFT,PUBLISHED'],
            'publishedAt' => ['nullable', 'date'],
        ], [
            'title.required' => 'Le titre est obligatoire.',
            'title.min' => 'Le titre doit faire au moins 3 caractères.',
            'content.required' => 'Le contenu est obligatoire.',
            'content.min' => 'Le contenu doit faire au moins 10 caractères.',
        ]);
    }

    /** @param array<string, mixed> $data */
    private function excerpt(array $data): ?string
    {
        if (! empty($data['excerpt'])) {
            return $data['excerpt'];
        }

        $plain = trim(preg_replace('/\s+/', ' ', strip_tags((string) ($data['content'] ?? ''))) ?? '');

        return $plain === '' ? null : mb_substr($plain, 0, 300);
    }

    private function uniqueSlug(string $source, ?string $ignoreId = null): string
    {
        $base = Str::slug($source);
        $base = $base !== '' ? mb_substr($base, 0, 180) : 'article';
        $slug = $base;
        $suffix = 2;

        while (BlogArticle::query()
            ->where('slug', $slug)
            ->when($ignoreId !== null, fn ($query) => $query->whereKeyNot($ignoreId))
            ->exists()) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }

    /**
     * @return array<string, mixed>
     */
    private function present(BlogArticle $article, bool $withContent): array
    {
        $data = [
            'id' => $article->id,
            'slug' => $article->slug,
            'title' => $article->title,
            'excerpt' => $article->excerpt,
            'coverImage' => $article->coverImage,
            'category' => $article->category,
            'tags' => $article->tags ?? [],
            'status' => $article->status?->value,
            'publishedAt' => $article->publishedAt?->toIso8601String(),
            'createdAt' => $article->createdAt?->toIso8601String(),
            'updatedAt' => $article->updatedAt?->toIso8601String(),
            'viewCount' => $article->viewCount,
            'author' => $article->author ? [
                'id' => $article->author->id,
                'firstName' => $article->author->firstName,
                'lastName' => $article->author->lastName,
                'avatar' => $article->author->avatar,
            ] : null,
        ];

        if ($withContent) {
            $data['content'] = $article->content;
        }

        return $data;
    }
}
