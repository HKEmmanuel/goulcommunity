<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ClaimStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Demande de revendication d'une page (club ou établissement).
 */
class PageClaim extends Model
{
    protected $table = 'page_claims';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'id',
        'userId',
        'pageType',
        'pageId',
        'requestedRole',
        'jobTitle',
        'motivation',
        'proofUrl',
        'status',
        'reviewedById',
        'reviewedAt',
        'rejectionReason',
    ];

    protected $casts = [
        'status' => ClaimStatus::class,
        'reviewedAt' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'userId');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewedById');
    }
}
