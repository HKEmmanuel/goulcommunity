<?php

use App\Support\SearchText;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Adds the normalised search column used by the world directory.
 *
 * The column is filled for existing rows in the same migration, so search keeps
 * working immediately after deployment.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('institutions', function (Blueprint $table) {
            $table->text('searchText')->nullable()->after('aliases');
        });

        DB::table('institutions')
            ->select('id', 'name', 'acronym', 'aliases', 'city', 'countryName')
            ->orderBy('id')
            ->chunk(1000, function ($rows) {
                foreach ($rows as $row) {
                    DB::table('institutions')->where('id', $row->id)->update([
                        'searchText' => SearchText::build([
                            $row->name,
                            $row->acronym,
                            $row->city,
                            $row->countryName,
                            implode(' ', SearchText::aliases($row->aliases)),
                        ]),
                    ]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('institutions', function (Blueprint $table) {
            $table->dropColumn('searchText');
        });
    }
};
