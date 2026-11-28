<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Str;

/**
 * Opaque identifiers.
 *
 * The legacy database uses cuid values, and the Next.js client validates page
 * identifiers with Zod's `cuid()` rule. New identifiers therefore keep the same
 * shape (a leading "c" followed by 24 lowercase base-36 characters) so that old
 * and new rows stay interchangeable.
 */
final class Ids
{
    public static function make(int $length = 24): string
    {
        $alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
        $tail = '';

        for ($i = 0; $i < $length; $i++) {
            $tail .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }

        return 'c'.$tail;
    }

    public static function slug(string $value, string $fallback = 'page'): string
    {
        $slug = Str::slug($value);

        return $slug !== '' ? $slug : $fallback;
    }

    /**
     * Build a slug that is unique for the given table, appending -2, -3 … when
     * needed. Never throws: callers deal with the returned value.
     */
    public static function uniqueSlug(string $table, string $value, ?string $ignoreId = null): string
    {
        $base = self::slug($value);
        $slug = $base;
        $suffix = 2;

        while (
            \DB::table($table)
                ->where('slug', $slug)
                ->when($ignoreId !== null, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }
}
