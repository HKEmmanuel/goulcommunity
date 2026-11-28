<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ReportStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Report extends Model
{
    protected $table = 'reports';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = null;

    protected $fillable = [
        'id', 'reporterId', 'targetType', 'targetId', 'reason', 'details', 'status', 'resolvedAt',
    ];

    protected function casts(): array
    {
        return [
            'status' => ReportStatus::class,
            'resolvedAt' => 'datetime',
            'createdAt' => 'datetime',
        ];
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporterId');
    }
}
