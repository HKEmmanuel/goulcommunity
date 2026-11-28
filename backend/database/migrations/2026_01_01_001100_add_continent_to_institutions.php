<?php

use App\Support\Continents;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Adds the continent of each institution.
 *
 * The value comes from the GeoNames mapping used by ROR (AF, AN, AS, EU, NA, OC,
 * SA). It is stored rather than derived at query time so that the filter and the
 * aggregations are simple indexed SQL, and so a territory keeps the continent
 * GeoNames assigns to it (Hong Kong → Asia, Réunion → Africa).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('institutions', function (Blueprint $table) {
            $table->string('continent', 2)->nullable()->after('countryName');
            $table->index('continent');
        });

        // Backfill from the static mapping: one update per distinct country.
        $countries = DB::table('institutions')
            ->select('country')
            ->whereNotNull('country')
            ->where('country', '!=', '')
            ->distinct()
            ->pluck('country');

        foreach ($countries as $country) {
            $continent = Continents::forCountry($country);

            if ($continent === null) {
                continue;
            }

            DB::table('institutions')
                ->where('country', $country)
                ->update(['continent' => $continent]);
        }
    }

    public function down(): void
    {
        Schema::table('institutions', function (Blueprint $table) {
            $table->dropIndex(['continent']);
            $table->dropColumn('continent');
        });
    }
};
