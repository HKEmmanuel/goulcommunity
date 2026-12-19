<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\DeviceToken;
use App\Models\User;
use Illuminate\Support\Facades\Http;

/**
 * Connexion Google et jetons d'appareil (FCM).
 */
class GoogleAndDevicesTest extends ApiTestCase
{
    public function test_a_google_token_creates_an_account_and_returns_a_token(): void
    {
        config(['services.google.client_id' => 'test-client-id.apps.googleusercontent.com']);

        Http::fake([
            'oauth2.googleapis.com/tokeninfo*' => Http::response([
                'aud' => 'test-client-id.apps.googleusercontent.com',
                'email' => 'nouveau.google@example.tg',
                'email_verified' => 'true',
                'given_name' => 'Awa',
                'family_name' => 'Google',
            ], 200),
        ]);

        $response = $this->postJson('/api/v1/auth/google', [
            'idToken' => 'jeton-de-test',
            'device' => 'android',
        ])->assertOk();

        $this->assertNotEmpty($response->json('token'));
        $this->assertSame('nouveau.google@example.tg', $response->json('user.email'));
        $this->assertDatabaseHas('users', ['email' => 'nouveau.google@example.tg']);
    }

    public function test_a_token_for_another_application_is_refused(): void
    {
        config(['services.google.client_id' => 'mon-client.apps.googleusercontent.com']);

        Http::fake([
            'oauth2.googleapis.com/tokeninfo*' => Http::response([
                'aud' => 'autre-client.apps.googleusercontent.com',
                'email' => 'x@example.tg',
                'email_verified' => 'true',
            ], 200),
        ]);

        $this->postJson('/api/v1/auth/google', ['idToken' => 'jeton-de-test'])
            ->assertStatus(422);
    }

    public function test_a_user_can_register_and_remove_a_device_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;
        $headers = ['Authorization' => "Bearer {$token}"];

        $this->withHeaders($headers)
            ->postJson('/api/v1/devices', [
                'token' => 'fcm-jeton-1234567890',
                'platform' => 'android',
            ])
            ->assertCreated();

        $this->assertDatabaseHas('device_tokens', [
            'userId' => $user->id,
            'token' => 'fcm-jeton-1234567890',
        ]);

        $this->withHeaders($headers)
            ->deleteJson('/api/v1/devices/fcm-jeton-1234567890')
            ->assertOk();

        $this->assertDatabaseMissing('device_tokens', ['token' => 'fcm-jeton-1234567890']);
    }

    public function test_logout_removes_the_device_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;
        $headers = ['Authorization' => "Bearer {$token}"];

        $this->withHeaders($headers)
            ->postJson('/api/v1/devices', ['token' => 'fcm-logout-1234567890'])
            ->assertCreated();

        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/logout', ['deviceToken' => 'fcm-logout-1234567890'])
            ->assertOk();

        $this->assertDatabaseMissing('device_tokens', ['token' => 'fcm-logout-1234567890']);
        $this->assertSame(0, DeviceToken::query()->where('userId', $user->id)->count());
    }
}
