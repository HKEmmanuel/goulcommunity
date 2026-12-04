<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Laravel écrit l'horodatage du jeton dans la colonne `created_at` ; la table
 * initiale du projet utilisait `createdAt`. On aligne le nom, sans toucher aux
 * installations où la colonne porte déjà le bon nom.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('password_reset_tokens', 'createdAt')
            && ! Schema::hasColumn('password_reset_tokens', 'created_at')) {
            Schema::table('password_reset_tokens', function (Blueprint $table) {
                $table->renameColumn('createdAt', 'created_at');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('password_reset_tokens', 'created_at')
            && ! Schema::hasColumn('password_reset_tokens', 'createdAt')) {
            Schema::table('password_reset_tokens', function (Blueprint $table) {
                $table->renameColumn('created_at', 'createdAt');
            });
        }
    }
};
