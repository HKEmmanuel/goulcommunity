<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "NotificationType" so imported data stays valid.
 */
enum NotificationType: string
{
    case NEW_POST = 'NEW_POST';
    case ANNOUNCEMENT = 'ANNOUNCEMENT';
    case EVENT = 'EVENT';
    case SYSTEM = 'SYSTEM';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}