<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PermissionKey;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Permission extends Model
{
    protected $table = 'permissions';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public $timestamps = false;

    protected $fillable = ['id', 'key', 'name', 'description'];

    protected function casts(): array
    {
        return [
            'key' => PermissionKey::class,
        ];
    }

    public function rolePermissions(): HasMany
    {
        return $this->hasMany(RolePermission::class, 'permissionId');
    }
}
