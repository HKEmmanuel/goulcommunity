<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Per-user read state. Reading a post never changes the state of other users.
 */
class ReadReceipt extends Model
{
    protected $table = 'read_receipts';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'readAt';

    public const UPDATED_AT = null;

    protected $fillable = ['id', 'userId', 'postId', 'readAt'];

    protected function casts(): array
    {
        return [
            'readAt' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'userId');
    }

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class, 'postId');
    }
}
