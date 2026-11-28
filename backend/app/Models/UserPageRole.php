<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PageType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A role held by a user on one specific page.
 *
 * `isActive` is false until the invitation is accepted, so an invitation never
 * grants authority by itself.
 */
class UserPageRole extends Model
{
    protected $table = 'user_page_roles';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'id', 'userId', 'roleId', 'pageType', 'institutionId', 'clubId',
        'invitedById', 'acceptedAt', 'isActive',
    ];

    protected function casts(): array
    {
        return [
            'pageType' => PageType::class,
            'isActive' => 'boolean',
            'acceptedAt' => 'datetime',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'userId');
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'roleId');
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class, 'institutionId');
    }

    public function club(): BelongsTo
    {
        return $this->belongsTo(Club::class, 'clubId');
    }

    public function invitedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invitedById');
    }

    public function extraPerms(): HasMany
    {
        return $this->hasMany(UserPageRolePermission::class, 'userPageRoleId');
    }

    public function pageId(): string
    {
        return (string) ($this->pageType === PageType::INSTITUTION ? $this->institutionId : $this->clubId);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('isActive', true);
    }

    public function scopeForPage(Builder $query, PageType $type, string $pageId): Builder
    {
        return $query->where('pageType', $type->value)->where(
            $type === PageType::INSTITUTION ? 'institutionId' : 'clubId',
            $pageId
        );
    }
}
