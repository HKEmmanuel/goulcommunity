<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Renouvelle les mots de passe des comptes de démonstration.
 *
 * Les identifiants de démonstration sont documentés en clair (README, guides) :
 * c'est acceptable pour une démo locale, jamais pour une instance publique. À
 * lancer juste avant l'ouverture au public, puis mettre à jour la documentation
 * ou communiquer les nouveaux identifiants aux personnes concernées.
 */
class RotateDemoPasswords extends Command
{
    protected $signature = 'goul:rotate-demo-passwords
                            {--password= : Mot de passe commun à tous les comptes (généré individuellement sinon)}
                            {--email=* : Adresses à traiter (par défaut, les comptes de démonstration connus)}
                            {--dry-run : Affiche ce qui serait fait sans rien écrire}';

    protected $description = 'Renouvelle les mots de passe des comptes de démonstration.';

    /** Comptes créés par les seeders de démonstration. */
    private const DEMO_EMAILS = [
        'admin@goulcommunity.tg',
        'moderateur@goulcommunity.tg',
        'recteur@univ-lome.tg',
        'president.techclub@esgis.org',
        'tresorier.robotique@univ-lome.tg',
        'amadou@demo.tg',
        'aicha@demo.tg',
        'kofi@demo.tg',
    ];

    public function handle(): int
    {
        $shared = (string) ($this->option('password') ?? '');
        $dryRun = (bool) $this->option('dry-run');
        $emails = $this->option('email') ?: self::DEMO_EMAILS;

        $rows = [];
        $changed = 0;

        foreach ($emails as $email) {
            $email = mb_strtolower(trim((string) $email));
            $user = User::query()->where('email', $email)->first();

            if ($user === null) {
                $rows[] = [$email, '—', 'introuvable', '—'];
                continue;
            }

            $password = $shared !== '' ? $shared : Str::password(16);

            if (! $dryRun) {
                $user->passwordHash = Hash::make($password);
                $user->save();
            }

            $changed++;
            $rows[] = [
                $email,
                trim($user->firstName.' '.$user->lastName),
                $dryRun ? 'à modifier' : 'modifié',
                $dryRun ? '—' : $password,
            ];
        }

        $this->newLine();
        $this->table(['E-mail', 'Nom', 'Statut', 'Nouveau mot de passe'], $rows);

        if ($dryRun) {
            $this->warn("Simulation : {$changed} compte(s) seraient modifiés, aucune écriture effectuée.");
        } else {
            $this->info("{$changed} mot(s) de passe renouvelé(s).");
            $this->line('Conservez ces valeurs hors du dépôt et mettez la documentation à jour.');
        }

        return self::SUCCESS;
    }
}
