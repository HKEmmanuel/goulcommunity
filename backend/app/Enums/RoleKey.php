<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "RoleKey" so imported data stays valid.
 */
enum RoleKey: string
{
    case SUPER_ADMIN = 'SUPER_ADMIN';
    case INSTITUTION_OWNER = 'INSTITUTION_OWNER';
    case INSTITUTION_MANAGER = 'INSTITUTION_MANAGER';
    case INSTITUTION_STUDENT_AFFAIRS = 'INSTITUTION_STUDENT_AFFAIRS';
    case INSTITUTION_COMMUNICATION = 'INSTITUTION_COMMUNICATION';
    case CLUB_PRESIDENT = 'CLUB_PRESIDENT';
    case CLUB_VICE_PRESIDENT = 'CLUB_VICE_PRESIDENT';
    case CLUB_SECRETARY = 'CLUB_SECRETARY';
    case CLUB_TREASURER = 'CLUB_TREASURER';
    case CLUB_COMMUNICATION = 'CLUB_COMMUNICATION';
    case CLUB_MODERATOR = 'CLUB_MODERATOR';
    case CLUB_MEMBER = 'CLUB_MEMBER';
    case CLUB_MANAGER = 'CLUB_MANAGER';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}