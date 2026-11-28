<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Speeds up the directory search.
 *
 * `LIKE '%…%'` cannot use a B-tree index, so a trigram GIN index is added when
 * the `pg_trgm` extension is available. Creating an extension requires elevated
 * rights; on managed PostgreSQL without them the migration logs a warning and
 * leaves search working (slower). See docs/DEVELOPMENT.md.
 *
 * This migration is deliberately NOT wrapped in a transaction: a refused
 * CREATE EXTENSION would otherwise abort the whole run.
 */
return new class extends Migration
{
    public $withinTransaction = false;

    public function up(): void
    {
        try {
            DB::statement('CREATE EXTENSION IF NOT EXISTS pg_trgm');
        } catch (\Throwable $e) {
            Log::warning('pg_trgm indisponible : la recherche reste fonctionnelle mais non indexée.', [
                'error' => $e->getMessage(),
            ]);

            return;
        }

        try {
            DB::statement('
                CREATE INDEX IF NOT EXISTS institutions_search_trgm
                ON institutions USING gin ("searchText" gin_trgm_ops)
            ');
        } catch (\Throwable $e) {
            Log::warning('Index trigramme non créé.', ['error' => $e->getMessage()]);
        }
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS institutions_search_trgm');
    }
};
