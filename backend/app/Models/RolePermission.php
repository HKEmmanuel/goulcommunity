<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PageType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RolePermission extends Model
{
    protected $table = 'role_permissions';

    public $incrementing = false;

    public $timestamps = false;

    protected $primaryKey = null;

    protected $fillable = ['roleId', 'permissionId'];

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'roleId');
    }

    public function permission(): BelongsTo
    {
        return $this->belongsTo(Permission::class, 'permissionId');
    }
}
