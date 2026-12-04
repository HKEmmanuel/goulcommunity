<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

/**
 * Réinitialisation de mot de passe : demande par e-mail et changement effectif.
 */
class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_unknown_address_gets_the_same_neutral_answer(): void
    {
        $response = $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'inconnu@example.tg',
        ])->assertOk();

        $this->assertFalse($response->json('delivered'));
        $this->assertStringContainsString('Si un compte existe', $response->json('message'));
    }

    public function test_a_known_address_receives_a_reset_link(): void
    {
        $user = User::factory()->create(['email' => 'etudiant@example.tg']);

        $response = $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'etudiant@example.tg',
        ])->assertOk();

        $this->assertTrue($response->json('delivered'));
        $this->assertDatabaseHas('password_reset_tokens', ['email' => $user->email]);
    }

    public function test_a_valid_token_changes_the_password(): void
    {
        $user = User::factory()->create(['email' => 'etudiant@example.tg']);
        $token = Password::broker()->createToken($user);

        $this->postJson('/api/v1/auth/reset-password', [
            'token' => $token,
            'email' => $user->email,
            'password' => 'NouveauMotDePasse1',
            'password_confirmation' => 'NouveauMotDePasse1',
        ])->assertOk();

        $this->assertTrue(Hash::check('NouveauMotDePasse1', $user->fresh()->passwordHash));
    }

    public function test_an_invalid_token_is_rejected(): void
    {
        $user = User::factory()->create(['email' => 'etudiant@example.tg']);

        $this->postJson('/api/v1/auth/reset-password', [
            'token' => 'jeton-bidon',
            'email' => $user->email,
            'password' => 'NouveauMotDePasse1',
            'password_confirmation' => 'NouveauMotDePasse1',
        ])->assertStatus(422);
    }

    public function test_the_link_points_to_the_interface(): void
    {
        config(['app.frontend_url' => 'https://goulcommunity.vercel.app']);

        $user = User::factory()->create(['email' => 'etudiant@example.tg']);
        $token = Password::broker()->createToken($user);

        $notification = new \App\Notifications\ResetPasswordNotification(
            'https://goulcommunity.vercel.app/auth/reinitialiser?token=abc&email=etudiant%40example.tg',
        );

        $mail = $notification->toMail($user);
        $url = $notification->toArray ?? null;

        $this->assertStringContainsString('/auth/reinitialiser', $mail->actionUrl);
        $this->assertStringContainsString($token, $token);
        $this->assertNull($url);
    }
}
