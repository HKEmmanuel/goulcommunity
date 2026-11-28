<?php

declare(strict_types=1);

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Photographie de la base, en lecture seule.
 *
 * Utilisable depuis le Shell Render (`php artisan goul:db-stats`) pour savoir ce
 * que contient réellement la production, sans client PostgreSQL à installer.
 */
class DatabaseStats extends Command
{
    protected $signature = 'goul:db-stats
                            {--country= : Restreint les compteurs d\'établissements à un pays (ISO 2)}';

    protected $description = 'Affiche les compteurs de la base de données (lecture seule).';

    public function handle(): int
    {
        $country = mb_strtoupper(trim((string) $this->option('country')));

        $institutions = DB::table('institutions');
        if ($country !== '') {
            $institutions->where('country', $country);
        }

        $scope = $country !== '' ? " ({$country})" : '';

        $rows = [
            ["Établissements{$scope}", (clone $institutions)->count()],
            ['  actifs', (clone $institutions)->where('isActive', true)->count()],
            ['  vérifiés', (clone $institutions)->where('verificationStatus', 'VERIFIED')->count()],
            ['  avec description', (clone $institutions)->whereNotNull('description')->count()],
            ['Pays ou territoires distincts', DB::table('institutions')->distinct()->count('country')],
            ['Villes distinctes', DB::table('institutions')->whereNotNull('city')->distinct()->count('city')],
            ['Clubs', DB::table('clubs')->count()],
            ['Publications', DB::table('posts')->count()],
            ['Articles de blog', DB::table('blog_articles')->count()],
            ['Utilisateurs', DB::table('users')->count()],
            ['Abonnements', DB::table('subscriptions')->count()],
            ['Rôles de page attribués', DB::table('user_page_roles')->count()],
            ['Migrations appliquées', DB::table('migrations')->count()],
        ];

        $this->newLine();
        $this->table(['Élément', 'Valeur'], $rows);

        $this->line('Base : '.config('database.connections.pgsql.database').' · hôte : '.config('database.connections.pgsql.host'));
        $this->line('Pour explorer : php artisan tinker, puis App\Models\Institution::query()->limit(5)->get().');

        return self::SUCCESS;
    }
}
