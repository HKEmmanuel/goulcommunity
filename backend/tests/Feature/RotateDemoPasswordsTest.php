<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Rotation des mots de passe de démonstration avant une mise en ligne publique.
 */
class RotateDemoPasswordsTest extends TestCase
{
    use RefreshDatabase;
    public function test_it_rotates_the_demo_password(): void
    {
        $user = User::factory()->create([
            'email' => 'admin@goulcommunity.tg',
            'passwordHash' => Hash::make('Admin2024!'),
        ]);

        $this->artisan('goul:rotate-demo-passwords', ['--password' => 'NouveauSecret2026!'])
            ->assertExitCode(0);

        $this->assertTrue(Hash::check('NouveauSecret2026!', $user->refresh()->passwordHash));
        $this->assertFalse(Hash::check('Admin2024!', $user->passwordHash));
    }

    public function test_a_dry_run_changes_nothing(): void
    {
        $user = User::factory()->create([
            'email' => 'admin@goulcommunity.tg',
            'passwordHash' => Hash::make('Admin2024!'),
        ]);

        $this->artisan('goul:rotate-demo-passwords', ['--dry-run' => true])->assertExitCode(0);

        $this->assertTrue(Hash::check('Admin2024!', $user->refresh()->passwordHash));
    }

    public function test_unknown_accounts_are_skipped_without_failing(): void
    {
        $this->artisan('goul:rotate-demo-passwords', ['--email' => ['absent@demo.tg']])
            ->assertExitCode(0);

        $this->assertDatabaseCount('users', 0);
    }
}
