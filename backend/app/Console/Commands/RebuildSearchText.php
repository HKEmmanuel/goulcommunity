<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Support\SearchText;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Rebuilds `institutions.searchText` for every row.
 *
 * Needed after the set of searchable fields changes (for instance when
 * programmes and domains were added), because the column is a denormalised
 * snapshot. Runs in chunks so the 32k+ catalogue is handled without loading it
 * entirely in memory.
 */
class RebuildSearchText extends Command
{
    protected $signature = 'goul:rebuild-search {--chunk=500}';

    protected $description = 'Reconstruit la colonne de recherche normalisée des établissements.';

    public function handle(): int
    {
        $chunk = max(50, (int) $this->option('chunk'));
        $updated = 0;
        $start = microtime(true);

        DB::table('institutions')
            ->select('id', 'name', 'acronym', 'aliases', 'city', 'countryName', 'programs', 'domains')
            ->orderBy('id')
            ->chunk($chunk, function ($rows) use (&$updated) {
                foreach ($rows as $row) {
                    DB::table('institutions')->where('id', $row->id)->update([
                        'searchText' => SearchText::build([
                            $row->name,
                            $row->acronym,
                            $row->city,
                            $row->countryName,
                            implode(' ', SearchText::aliases($row->aliases)),
                            $row->programs,
                            $row->domains,
                        ]),
                    ]);

                    $updated++;
                }
            });

        \Illuminate\Support\Facades\Cache::forget('institutions:facets');

        $this->info(sprintf(
            '%d établissements renormalisés en %.1f s.',
            $updated,
            microtime(true) - $start
        ));

        return self::SUCCESS;
    }
}
