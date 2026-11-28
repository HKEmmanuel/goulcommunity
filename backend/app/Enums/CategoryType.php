<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "CategoryType" so imported data stays valid.
 */
enum CategoryType: string
{
    case INSTITUTION = 'INSTITUTION';
    case CLUB = 'CLUB';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}