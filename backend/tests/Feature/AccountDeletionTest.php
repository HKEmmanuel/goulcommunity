<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Club;
use App\Models\Post;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

/**
 * Suppression de compte par son titulaire — exigée par Google Play.
 */
class AccountDeletionTest extends ApiTestCase
{
    public function test_the_password_is_required_to_delete_the_account(): void
    {
        $user = User::factory()->create([
            'passwordHash' => Hash::make('MotDePasse1'),
        ]);
        $token = $user->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
            ->deleteJson('/api/v1/auth/me', ['password' => 'mauvais'])
            ->assertStatus(422);

        $this->assertDatabaseHas('users', ['id' => $user->id]);
    }

    public function test_deleting_the_account_removes_the_user_and_their_access(): void
    {
        $user = User::factory()->create([
            'passwordHash' => Hash::make('MotDePasse1'),
            'systemRole' => UserRole::STUDENT,
        ]);
        $token = $user->createToken('test')->plainTextToken;

        // Une publication de l'utilisateur : la clé étrangère bloque la suppression.
        $club = Club::factory()->create();

        $post = Post::query()->create([
            'id' => \App\Support\Ids::make(),
            'authorId' => $user->id,
            'pageType' => 'CLUB',
            'clubId' => $club->id,
            'institutionId' => null,
            'title' => 'Publication de test',
            'content' => 'Contenu',
            'status' => 'PUBLISHED',
            'publishedAt' => now(),
        ]);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->deleteJson('/api/v1/auth/me', ['password' => 'MotDePasse1'])
            ->assertOk()
            ->assertJson(['success' => true]);

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseMissing('posts', ['id' => $post->id]);
    }

    public function test_the_last_administrator_cannot_delete_their_account(): void
    {
        $admin = User::factory()->create([
            'passwordHash' => Hash::make('MotDePasse1'),
            'systemRole' => UserRole::SUPER_ADMIN,
        ]);
        $token = $admin->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
            ->deleteJson('/api/v1/auth/me', ['password' => 'MotDePasse1'])
            ->assertStatus(422);

        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }
}
