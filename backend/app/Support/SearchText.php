<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Str;

/**
 * Accent- and case-insensitive search text.
 *
 * PostgreSQL's `unaccent` extension requires superuser rights on older servers,
 * so the normalised form is computed in PHP and stored in a dedicated column.
 * This keeps search behaviour identical on every environment.
 */
final class SearchText
{
    /** Lowercase, strip accents, keep alphanumerics only. */
    public static function normalize(string $value): string
    {
        $value = mb_strtolower(trim($value));
        $value = Str::ascii($value);
        $value = preg_replace('/[^a-z0-9]+/', ' ', $value) ?? $value;

        return trim(preg_replace('/\s+/', ' ', $value) ?? $value);
    }

    /**
     * Builds the searchable representation of an institution.
     *
     * @param  list<string|null>  $parts
     */
    public static function build(array $parts): string
    {
        $values = [];

        foreach ($parts as $part) {
            if (! is_string($part) || trim($part) === '') {
                continue;
            }

            $values[] = $part;
        }

        return self::normalize(implode(' ', $values));
    }

    /** Decodes a JSON list of aliases into a plain array. */
    public static function aliases(?string $json): array
    {
        if ($json === null || trim($json) === '') {
            return [];
        }

        $decoded = json_decode($json, true);

        return is_array($decoded) ? array_values(array_filter($decoded, 'is_string')) : [];
    }
}
