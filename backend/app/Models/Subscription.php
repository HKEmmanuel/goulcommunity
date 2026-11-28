<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PageType;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A user follows exactly one page (institution XOR club).
 *
 * The two scopes are deliberately separate: following an institution never
 * creates subscriptions for its clubs.
 *
 * @property PageType $pageType
 */
class Subscription extends Model
{
    use HasFactory;

    protected $table = 'subscriptions';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = null;

    protected $fillable = ['id', 'userId', 'pageType', 'institutionId', 'clubId'];

    protected function casts(): array
    {
        return [
            'pageType' => PageType::class,
            'createdAt' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'userId');
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class, 'institutionId');
    }

    public function club(): BelongsTo
    {
        return $this->belongsTo(Club::class, 'clubId');
    }

    /** The page this subscription targets, whatever its kind. */
    public function page(): Institution|Club|null
    {
        return $this->pageType === PageType::INSTITUTION ? $this->institution : $this->club;
    }

    public function pageId(): string
    {
        return (string) ($this->pageType === PageType::INSTITUTION ? $this->institutionId : $this->clubId);
    }
}
