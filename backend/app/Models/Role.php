<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\RoleKey;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    use HasFactory;

    protected $table = 'roles';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public $timestamps = false;

    protected $fillable = ['id', 'key', 'name', 'description', 'scope'];

    protected function casts(): array
    {
        return [
            'key' => RoleKey::class,
        ];
    }

    public function rolePermissions(): HasMany
    {
        return $this->hasMany(RolePermission::class, 'roleId');
    }

    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'role_permissions', 'roleId', 'permissionId');
    }

    public function userPageRoles(): HasMany
    {
        return $this->hasMany(UserPageRole::class, 'roleId');
    }

    /** @return list<string> */
    public function permissionKeys(): array
    {
        return $this->permissions->pluck('key')->map->value->all();
    }
}
