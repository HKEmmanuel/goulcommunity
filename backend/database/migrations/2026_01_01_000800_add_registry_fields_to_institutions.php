<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * External registry metadata for the world directory.
 *
 * Institutions imported from ROR (Research Organization Registry, CC0) are
 * identified by a stable external id so that re-imports update instead of
 * duplicating. Curated institutions keep their content and are simply linked to
 * their registry entry.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('institutions', function (Blueprint $table) {
            $table->string('externalId', 120)->nullable()->after('slug');
            $table->string('externalSource', 20)->nullable()->after('externalId');
            $table->string('acronym', 80)->nullable()->after('name');
            $table->string('countryName', 120)->nullable()->after('country');
            $table->decimal('latitude', 10, 7)->nullable()->after('countryName');
            $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
            // JSON array of alternative names (labels, aliases) used for search.
            $table->text('aliases')->nullable()->after('longitude');
        });

        // A registry entry maps to exactly one institution.
        DB::statement('
            CREATE UNIQUE INDEX institutions_external_id_unique
            ON institutions ("externalId")
            WHERE "externalId" IS NOT NULL
        ');

        DB::statement('CREATE INDEX institutions_external_source_index ON institutions ("externalSource")');
        DB::statement('CREATE INDEX institutions_country_name_index ON institutions ("countryName")');
        DB::statement('CREATE INDEX institutions_type_index ON institutions (type)');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS institutions_type_index');
        DB::statement('DROP INDEX IF EXISTS institutions_country_name_index');
        DB::statement('DROP INDEX IF EXISTS institutions_external_source_index');
        DB::statement('DROP INDEX IF EXISTS institutions_external_id_unique');

        Schema::table('institutions', function (Blueprint $table) {
            $table->dropColumn(['externalId', 'externalSource', 'acronym', 'countryName', 'latitude', 'longitude', 'aliases']);
        });
    }
};
