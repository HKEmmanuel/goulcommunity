<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PostStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Article du blog éditorial (indépendant des publications de pages).
 */
class BlogArticle extends Model
{
    use HasFactory;

    protected $table = 'blog_articles';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'id', 'slug', 'title', 'excerpt', 'content', 'coverImage', 'category',
        'tags', 'status', 'authorId', 'publishedAt', 'viewCount',
    ];

    protected function casts(): array
    {
        return [
            'status' => PostStatus::class,
            'tags' => 'array',
            'publishedAt' => 'datetime',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
            'viewCount' => 'integer',
        ];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'authorId');
    }

    /** Articles réellement visibles par le public. */
    public function scopePublished(Builder $query): Builder
    {
        return $query
            ->where('status', PostStatus::PUBLISHED)
            ->whereNotNull('publishedAt')
            ->where('publishedAt', '<=', now());
    }
}
