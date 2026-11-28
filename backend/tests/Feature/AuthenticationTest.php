<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;

class AuthenticationTest extends ApiTestCase
{
    public function test_user_can_login_with_valid_credentials(): void
    {
        $user = User::factory()->create([
            'email' => 'student@example.test',
            'passwordHash' => Hash::make('Password1'),
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'student@example.test',
            'password' => 'Password1',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'email', 'systemRole']]);

        $this->assertSame($user->id, $response->json('user.id'));
        $this->assertDatabaseCount('personal_access_tokens', 1);
    }

    public function test_login_is_case_insensitive_on_email(): void
    {
        User::factory()->create([
            'email' => 'mixed@example.test',
            'passwordHash' => Hash::make('Password1'),
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'MIXED@Example.test',
            'password' => 'Password1',
        ])->assertOk();
    }

    public function test_login_fails_with_wrong_password(): void
    {
        User::factory()->create([
            'email' => 'student@example.test',
            'passwordHash' => Hash::make('Password1'),
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'student@example.test',
            'password' => 'WrongPassword1',
        ])->assertStatus(422);
    }

    public function test_inactive_account_cannot_login(): void
    {
        User::factory()->inactive()->create([
            'email' => 'off@example.test',
            'passwordHash' => Hash::make('Password1'),
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'off@example.test',
            'password' => 'Password1',
        ])->assertStatus(403);
    }

    /**
     * Accounts created by the legacy bcryptjs application use `$2a$` hashes.
     * They must still be able to sign in, and get upgraded transparently.
     */
    public function test_legacy_bcrypt_hash_is_accepted_and_upgraded(): void
    {
        $legacyHash = '$2a$'.substr(Hash::make('Password1'), 4);

        $user = User::factory()->create([
            'email' => 'legacy@example.test',
            'passwordHash' => $legacyHash,
        ]);

        $this->assertStringStartsWith('$2a$', $user->passwordHash);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'legacy@example.test',
            'password' => 'Password1',
        ])->assertOk();

        $this->assertStringStartsWith('$2y$', $user->refresh()->passwordHash);
    }

    public function test_registration_creates_a_student_and_returns_a_token(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'firstName' => 'Awa',
            'lastName' => 'Diallo',
            'username' => 'awa_d',
            'email' => 'awa@example.test',
            'password' => 'Password1',
        ]);

        $response->assertCreated()->assertJsonStructure(['token', 'userId', 'user']);

        $user = User::query()->where('email', 'awa@example.test')->firstOrFail();
        $this->assertSame(UserRole::STUDENT, $user->systemRole);
        $this->assertDatabaseHas('audit_logs', ['action' => 'USER_REGISTERED', 'actorId' => $user->id]);
    }

    public function test_registration_rejects_duplicate_email(): void
    {
        User::factory()->create(['email' => 'dup@example.test']);

        $this->postJson('/api/v1/auth/register', [
            'firstName' => 'Awa',
            'lastName' => 'Diallo',
            'username' => 'awa_d',
            'email' => 'dup@example.test',
            'password' => 'Password1',
        ])->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_authenticated_user_can_read_and_update_profile(): void
    {
        $user = User::factory()->create(['bio' => null]);
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);

        $this->patchJson('/api/v1/auth/me', [
            'bio' => 'Étudiant en génie logiciel',
            'city' => 'Lomé',
        ])->assertOk()->assertJsonPath('user.bio', 'Étudiant en génie logiciel');

        $this->assertSame('Lomé', $user->refresh()->city);
    }

    public function test_password_change_requires_the_current_password(): void
    {
        $user = User::factory()->create(['passwordHash' => Hash::make('Password1')]);
        Sanctum::actingAs($user);

        $this->patchJson('/api/v1/auth/me', [
            'newPassword' => 'NewPassword1',
        ])->assertStatus(422)->assertJsonValidationErrors('currentPassword');
    }

    public function test_password_change_succeeds_with_the_current_password(): void
    {
        $user = User::factory()->create(['passwordHash' => Hash::make('Password1')]);
        Sanctum::actingAs($user);

        $this->patchJson('/api/v1/auth/me', [
            'currentPassword' => 'Password1',
            'newPassword' => 'NewPassword1',
        ])->assertOk();

        $this->assertTrue(Hash::check('NewPassword1', $user->refresh()->passwordHash));
    }

    public function test_logout_revokes_the_current_token(): void
    {
        $user = User::factory()->create(['passwordHash' => Hash::make('Password1')]);

        $token = $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'Password1',
        ])->json('token');

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }
}
