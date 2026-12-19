<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\DeviceToken;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * Envoi des notifications push via FCM (HTTP v1).
 *
 * Actif seulement si un compte de service Firebase est configuré
 * (`FIREBASE_CREDENTIALS`, JSON encodé en base64). Sans lui, tout est ignoré :
 * l'application ne doit jamais échouer parce qu'un push n'a pas pu partir.
 */
class PushSender
{
    /** @return array<string, mixed> */
    public static function credentials(): array
    {
        $raw = (string) config('services.fcm.credentials');

        if ($raw === '') {
            return [];
        }

        $decoded = base64_decode($raw, true);
        $json = $decoded !== false ? $decoded : $raw;
        $data = json_decode($json, true);

        return is_array($data) ? $data : [];
    }

    public static function enabled(): bool
    {
        $credentials = self::credentials();

        return ! empty($credentials['project_id'])
            && ! empty($credentials['private_key'])
            && ! empty($credentials['client_email']);
    }

    /**
     * @param  array<int, string>  $userIds
     * @param  array<string, string|int>  $data  données lues par l'application
     */
    public static function sendToUsers(array $userIds, array $data, ?string $title = null, ?string $body = null): void
    {
        if (! self::enabled() || $userIds === []) {
            return;
        }

        $tokens = DeviceToken::query()->whereIn('userId', $userIds)->pluck('token');

        foreach ($tokens as $token) {
            try {
                self::send($token, $data, $title, $body);
            } catch (\Throwable $exception) {
                // Un push ne doit jamais casser la publication d'un contenu.
                report($exception);
            }
        }
    }

    /** @param  array<string, string|int>  $data */
    private static function send(string $token, array $data, ?string $title, ?string $body): void
    {
        $credentials = self::credentials();
        $project = (string) $credentials['project_id'];

        $message = [
            'token' => $token,
            'data' => array_map(static fn ($value): string => (string) $value, $data),
            'android' => ['priority' => 'high'],
        ];

        if ($title !== null) {
            $message['notification'] = ['title' => $title, 'body' => $body ?? ''];
        }

        $response = Http::withToken(self::accessToken($credentials))
            ->timeout(15)
            ->post("https://fcm.googleapis.com/v1/projects/{$project}/messages:send", ['message' => $message]);

        // Jeton mort (application désinstallée, jeton expiré) : on le retire.
        if ($response->status() === 404 || str_contains($response->body(), 'UNREGISTERED')) {
            DeviceToken::query()->where('token', $token)->delete();
        }
    }

    /** @param  array<string, mixed>  $credentials */
    private static function accessToken(array $credentials): string
    {
        return Cache::remember('fcm_access_token', 3300, function () use ($credentials): string {
            $now = time();
            $encode = static fn (array $value): string => rtrim(
                strtr(base64_encode(json_encode($value)), '+/', '-_'),
                '=',
            );

            $header = $encode(['alg' => 'RS256', 'typ' => 'JWT']);
            $claims = $encode([
                'iss' => $credentials['client_email'],
                'scope' => 'https://www.googleapis.com/auth/firebase.messaging',
                'aud' => 'https://oauth2.googleapis.com/token',
                'iat' => $now,
                'exp' => $now + 3600,
            ]);

            $unsigned = $header.'.'.$claims;
            openssl_sign($unsigned, $signature, $credentials['private_key'], OPENSSL_ALGO_SHA256);
            $assertion = $unsigned.'.'.rtrim(strtr(base64_encode($signature), '+/', '-_'), '=');

            $response = Http::asForm()->timeout(15)->post('https://oauth2.googleapis.com/token', [
                'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                'assertion' => $assertion,
            ]);

            if (! $response->ok()) {
                throw new \RuntimeException('Jeton FCM indisponible : '.$response->body());
            }

            return (string) $response->json('access_token');
        });
    }
}
