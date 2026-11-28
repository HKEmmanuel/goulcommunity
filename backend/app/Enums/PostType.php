<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "PostType" so imported data stays valid.
 */
enum PostType: string
{
    case NEWS = 'NEWS';
    case ANNOUNCEMENT = 'ANNOUNCEMENT';
    case EVENT = 'EVENT';
    case PRACTICAL = 'PRACTICAL';
    case OFFICIAL = 'OFFICIAL';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}