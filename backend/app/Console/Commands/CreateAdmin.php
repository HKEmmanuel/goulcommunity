<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use App\Support\Ids;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Creates the first platform administrator.
 *
 * No password is ever hard-coded: either you pass one explicitly, or a strong
 * random password is generated and printed once.
 */
class CreateAdmin extends Command
{
    protected $signature = 'goul:create-admin
                            {email : Adresse e-mail de l\'administrateur}
                            {--first=Admin : Prénom}
                            {--last=GOULCOMMUNITY : Nom}
                            {--username= : Nom d\'utilisateur (déduit de l\'e-mail sinon)}
                            {--password= : Mot de passe (généré aléatoirement sinon)}';

    protected $description = 'Crée un compte administrateur général.';

    public function handle(): int
    {
        $email = mb_strtolower(trim((string) $this->argument('email')));

        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('Adresse e-mail invalide.');

            return self::FAILURE;
        }

        if (User::query()->where('email', $email)->exists()) {
            $user = User::query()->where('email', $email)->first();
            $user->systemRole = UserRole::SUPER_ADMIN;
            $user->isActive = true;
            $user->save();

            $this->info("Le compte {$email} existe déjà : rôle Administrateur général appliqué.");

            return self::SUCCESS;
        }

        $password = (string) ($this->option('password') ?: Str::password(20, symbols: false));
        $username = (string) ($this->option('username') ?: Str::slug(explode('@', $email)[0], '_'));

        $user = User::query()->create([
            'id' => Ids::make(),
            'email' => $email,
            'username' => $username,
            'passwordHash' => Hash::make($password),
            'firstName' => (string) $this->option('first'),
            'lastName' => (string) $this->option('last'),
            'country' => 'TG',
            'systemRole' => UserRole::SUPER_ADMIN,
            'isActive' => true,
        ]);

        $this->info('Administrateur général créé :');
        $this->line("  e-mail   : {$user->email}");
        $this->line("  username : {$user->username}");

        if (! $this->option('password')) {
            $this->line("  mot de passe (affiché une seule fois) : {$password}");
        }

        return self::SUCCESS;
    }
}
