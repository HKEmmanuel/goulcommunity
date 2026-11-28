<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "PageType" so imported data stays valid.
 */
enum PageType: string
{
    case INSTITUTION = 'INSTITUTION';
    case CLUB = 'CLUB';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}