<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "PostStatus" so imported data stays valid.
 */
enum PostStatus: string
{
    case DRAFT = 'DRAFT';
    case PUBLISHED = 'PUBLISHED';
    case WITHDRAWN = 'WITHDRAWN';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}