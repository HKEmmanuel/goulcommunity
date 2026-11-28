<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "PermissionKey" so imported data stays valid.
 */
enum PermissionKey: string
{
    case PUBLISH_POST = 'PUBLISH_POST';
    case SEND_ANNOUNCEMENT = 'SEND_ANNOUNCEMENT';
    case MANAGE_INFO = 'MANAGE_INFO';
    case MANAGE_MEMBERS = 'MANAGE_MEMBERS';
    case MANAGE_ACCESS = 'MANAGE_ACCESS';
    case VIEW_STATS = 'VIEW_STATS';
    case MODERATE = 'MODERATE';
    case MANAGE_FINANCES = 'MANAGE_FINANCES';
    case VALIDATE_AFFILIATION = 'VALIDATE_AFFILIATION';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}