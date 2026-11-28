<?php

declare(strict_types=1);

namespace App\Support;

/**
 * Normalises post attachments.
 *
 * Legacy rows stored the whole attachment list as a JSON string inside the
 * `image` column; new rows use the dedicated `media` jsonb column. Both shapes
 * are exposed through the same canonical list of {url, type, name, size}.
 */
final class MediaPayload
{
    /**
     * @return list<array{url: string, type: string, name: ?string, size: ?int}>
     */
    public static function normalise(?string $image, ?array $media): array
    {
        if (is_array($media) && $media !== []) {
            return self::clean($media);
        }

        if ($image !== null && $image !== '' && str_starts_with(ltrim($image), '[')) {
            $decoded = json_decode($image, true);

            if (is_array($decoded)) {
                return self::clean($decoded);
            }
        }

        if ($image !== null && $image !== '') {
            return [[
                'url' => $image,
                'type' => self::guessType($image),
                'name' => null,
                'size' => null,
            ]];
        }

        return [];
    }

    /**
     * Validate and strip an incoming attachment list.
     *
     * @return list<array{url: string, type: string, name: ?string, size: ?int}>
     */
    public static function clean(array $items): array
    {
        $clean = [];

        foreach ($items as $item) {
            if (is_string($item)) {
                $clean[] = ['url' => $item, 'type' => self::guessType($item), 'name' => null, 'size' => null];

                continue;
            }

            if (! is_array($item) || ! isset($item['url']) || ! is_string($item['url']) || $item['url'] === '') {
                continue;
            }

            $url = $item['url'];
            $type = in_array(($item['type'] ?? null), ['image', 'video', 'file'], true)
                ? $item['type']
                : self::guessType($url);

            $clean[] = [
                'url' => $url,
                'type' => $type,
                'name' => isset($item['name']) ? (string) $item['name'] : null,
                'size' => isset($item['size']) ? (int) $item['size'] : null,
            ];
        }

        return $clean;
    }

    public static function guessType(string $url): string
    {
        $extension = strtolower(pathinfo(parse_url($url, PHP_URL_PATH) ?: $url, PATHINFO_EXTENSION));

        return match (true) {
            in_array($extension, ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg'], true) => 'image',
            in_array($extension, ['mp4', 'webm', 'mov', 'm4v'], true) => 'video',
            default => 'file',
        };
    }
}
