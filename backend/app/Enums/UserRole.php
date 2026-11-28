<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "UserRole" so imported data stays valid.
 */
enum UserRole: string
{
    case USER = 'USER';
    case STUDENT = 'STUDENT';
    case CLUB_LEADER = 'CLUB_LEADER';
    case INSTITUTION_ADMIN = 'INSTITUTION_ADMIN';
    case MODERATOR = 'MODERATOR';
    case SUPER_ADMIN = 'SUPER_ADMIN';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}