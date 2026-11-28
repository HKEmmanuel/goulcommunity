<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PageType;
use App\Enums\VerificationStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Club extends Model
{
    use HasFactory;

    protected $table = 'clubs';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'id', 'name', 'slug', 'logo', 'coverImage', 'description', 'longDescription',
        'motto', 'foundedYear', 'meetingPlace', 'meetingSchedule', 'membershipFee',
        'targetAudience', 'registrationNumber', 'categoryId', 'institutionId',
        'parentClubId', 'isOfficial', 'verificationStatus', 'isActive', 'country',
        'city', 'phone', 'email', 'website', 'socialLinks', 'subscriberCount',
    ];

    protected function casts(): array
    {
        return [
            'verificationStatus' => VerificationStatus::class,
            'isOfficial' => 'boolean',
            'isActive' => 'boolean',
            'subscriberCount' => 'integer',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    public function pageType(): PageType
    {
        return PageType::CLUB;
    }

    // ── Relations ───────────────────────────────────────────────────────────

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'categoryId');
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class, 'institutionId');
    }

    public function parentClub(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parentClubId');
    }

    public function subClubs(): HasMany
    {
        return $this->hasMany(self::class, 'parentClubId');
    }

    public function outgoingAffiliations(): HasMany
    {
        return $this->hasMany(ClubAffiliationRequest::class, 'sourceClubId');
    }

    public function incomingAffiliations(): HasMany
    {
        return $this->hasMany(ClubAffiliationRequest::class, 'targetClubId');
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'clubId');
    }

    public function userPageRoles(): HasMany
    {
        return $this->hasMany(UserPageRole::class, 'clubId');
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class, 'clubId');
    }

    public function scopeVisible(Builder $query): Builder
    {
        return $query->where('isActive', true);
    }
}
