<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PageType;
use App\Enums\PostStatus;
use App\Enums\PostType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Post extends Model
{
    use HasFactory;

    protected $table = 'posts';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'id', 'title', 'content', 'image', 'media', 'authorId', 'pageType',
        'institutionId', 'clubId', 'type', 'status', 'notifySubscribers', 'publishedAt',
    ];

    protected function casts(): array
    {
        return [
            'pageType' => PageType::class,
            'type' => PostType::class,
            'status' => PostStatus::class,
            'notifySubscribers' => 'boolean',
            'media' => 'array',
            'publishedAt' => 'datetime',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'authorId');
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class, 'institutionId');
    }

    public function club(): BelongsTo
    {
        return $this->belongsTo(Club::class, 'clubId');
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class, 'postId');
    }

    public function readReceipts(): HasMany
    {
        return $this->hasMany(ReadReceipt::class, 'postId');
    }

    /** The page this post belongs to. */
    public function pageId(): string
    {
        return (string) ($this->pageType === PageType::INSTITUTION ? $this->institutionId : $this->clubId);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', PostStatus::PUBLISHED);
    }

    /** Human readable source name, whatever the page kind. */
    public function sourceName(): string
    {
        return $this->institution?->name ?? $this->club?->name ?? 'Page officielle';
    }
}
