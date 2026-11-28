<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "VerificationStatus" so imported data stays valid.
 */
enum VerificationStatus: string
{
    case UNVERIFIED = 'UNVERIFIED';
    case CLAIMED = 'CLAIMED';
    case VERIFIED = 'VERIFIED';
    case SUSPENDED = 'SUSPENDED';
    case REJECTED = 'REJECTED';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}