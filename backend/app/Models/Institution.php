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

class Institution extends Model
{
    use HasFactory;

    protected $table = 'institutions';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'id', 'name', 'acronym', 'slug', 'externalId', 'externalSource',
        'logo', 'coverImage', 'description', 'longDescription',
        'type', 'motto', 'foundedYear', 'accreditations', 'campusList', 'faculties',
        'address', 'city', 'country', 'countryName', 'latitude', 'longitude', 'aliases', 'searchText',
        'phone', 'email', 'website', 'socialLinks',
        'programs', 'domains', 'verificationStatus', 'isActive', 'categoryId',
        'subscriberCount',
    ];

    protected function casts(): array
    {
        return [
            'verificationStatus' => VerificationStatus::class,
            'isActive' => 'boolean',
            'foundedYear' => 'integer',
            'subscriberCount' => 'integer',
            'latitude' => 'float',
            'longitude' => 'float',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    public function pageType(): PageType
    {
        return PageType::INSTITUTION;
    }

    /**
     * Keeps the normalised search column in sync whatever the write path
     * (admin form, API, seeder). Bulk imports set it explicitly.
     */
    protected static function booted(): void
    {
        static::saving(function (self $institution): void {
            $institution->searchText = \App\Support\SearchText::build([
                $institution->name,
                $institution->acronym,
                $institution->city,
                $institution->countryName,
                implode(' ', \App\Support\SearchText::aliases($institution->aliases)),
                // Programmes and domains are searchable too, so the directory can
                // filter by diploma level ("licence", "master"…) and by field.
                $institution->programs,
                $institution->domains,
            ]);
        });

        // Directory aggregations are cached; any write invalidates them.
        static::saved(fn () => \Illuminate\Support\Facades\Cache::forget('institutions:facets'));
        static::deleted(fn () => \Illuminate\Support\Facades\Cache::forget('institutions:facets'));
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'categoryId');
    }

    public function clubs(): HasMany
    {
        return $this->hasMany(Club::class, 'institutionId');
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'institutionId');
    }

    public function userPageRoles(): HasMany
    {
        return $this->hasMany(UserPageRole::class, 'institutionId');
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class, 'institutionId');
    }

    public function activeClubs(): HasMany
    {
        return $this->clubs()->where('isActive', true);
    }

    public function scopeVisible(Builder $query): Builder
    {
        return $query->where('isActive', true);
    }

    public function scopeVerified(Builder $query): Builder
    {
        return $query->where('verificationStatus', VerificationStatus::VERIFIED);
    }
}
