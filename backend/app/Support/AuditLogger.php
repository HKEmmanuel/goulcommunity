<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Append-only trail for sensitive operations (roles, certifications, deletions).
 */
final class AuditLogger
{
    public static function log(
        ?User $actor,
        string $action,
        ?string $targetType = null,
        ?string $targetId = null,
        array $meta = [],
        ?Request $request = null,
    ): AuditLog {
        return AuditLog::query()->create([
            'id' => Ids::make(),
            'actorId' => $actor?->id,
            'action' => $action,
            'targetType' => $targetType,
            'targetId' => $targetId,
            'meta' => $meta ?: null,
            'ipAddress' => $request?->ip(),
        ]);
    }
}
