<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\AffiliationStatus;
use App\Enums\PageType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A club asking to be attached to a parent club or to an institution.
 */
class ClubAffiliationRequest extends Model
{
    protected $table = 'club_affiliation_requests';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'id', 'sourceClubId', 'targetType', 'targetClubId', 'targetInstitutionId',
        'requestedById', 'status', 'message', 'responseNote',
    ];

    protected function casts(): array
    {
        return [
            'targetType' => PageType::class,
            'status' => AffiliationStatus::class,
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    public function sourceClub(): BelongsTo
    {
        return $this->belongsTo(Club::class, 'sourceClubId');
    }

    public function targetClub(): BelongsTo
    {
        return $this->belongsTo(Club::class, 'targetClubId');
    }

    public function targetInstitution(): BelongsTo
    {
        return $this->belongsTo(Institution::class, 'targetInstitutionId');
    }

    public function requestedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requestedById');
    }
}
