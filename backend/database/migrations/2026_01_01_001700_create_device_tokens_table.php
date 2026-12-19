<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Jetons FCM des appareils, pour les notifications push.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('device_tokens', function (Blueprint $table) {
            $table->string('id', 40)->primary();
            $table->string('userId', 40);
            $table->string('token', 300)->unique();
            $table->string('platform', 20)->default('android');
            $table->timestamp('createdAt')->useCurrent();
            $table->timestamp('updatedAt')->useCurrent();

            $table->foreign('userId')->references('id')->on('users')->onDelete('cascade');
            $table->index('userId');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('device_tokens');
    }
};
