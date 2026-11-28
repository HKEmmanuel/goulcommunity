<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "ReportStatus" so imported data stays valid.
 */
enum ReportStatus: string
{
    case PENDING = 'PENDING';
    case REVIEWED = 'REVIEWED';
    case RESOLVED = 'RESOLVED';
    case DISMISSED = 'DISMISSED';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}