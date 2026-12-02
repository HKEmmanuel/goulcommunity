<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Proposition automatique de nom d'utilisateur à l'inscription.
 */
class UsernameSuggestionTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_builds_a_username_from_the_name(): void
    {
        $response = $this->getJson('/api/v1/auth/username-suggestion?firstName=Amadou&lastName=Koné')
            ->assertOk();

        $this->assertSame('amadou_kone', $response->json('base'));
        $this->assertTrue($response->json('available'));
        $this->assertSame('amadou_kone', $response->json('suggestion'));
    }

    public function test_it_proposes_a_free_variant_when_taken(): void
    {
        User::factory()->create(['username' => 'amadou_kone']);

        $response = $this->getJson('/api/v1/auth/username-suggestion?username=amadou_kone')
            ->assertOk();

        $this->assertFalse($response->json('available'));
        $this->assertSame('amadou_kone2', $response->json('suggestion'));
    }

    public function test_a_short_name_gets_a_safe_default(): void
    {
        $response = $this->getJson('/api/v1/auth/username-suggestion?firstName=A&lastName=B')
            ->assertOk();

        $this->assertSame('a_b', $response->json('base'));
    }
}
