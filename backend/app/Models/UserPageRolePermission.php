<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserPageRolePermission extends Model
{
    protected $table = 'user_page_role_permissions';

    public $incrementing = false;

    public $timestamps = false;

    protected $primaryKey = null;

    protected $fillable = ['userPageRoleId', 'permissionId'];

    public function userPageRole(): BelongsTo
    {
        return $this->belongsTo(UserPageRole::class, 'userPageRoleId');
    }

    public function permission(): BelongsTo
    {
        return $this->belongsTo(Permission::class, 'permissionId');
    }
}
