<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Moderation reports, audit trail and API tokens (Sanctum).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('reporterId', 64);
            $table->string('targetType', 20);
            $table->string('targetId', 64);
            $table->string('reason', 300);
            $table->text('details')->nullable();
            $table->string('status', 20)->default('PENDING');
            $table->timestampTz('resolvedAt')->nullable();
            $table->timestampTz('createdAt')->useCurrent();

            $table->foreign('reporterId')->references('id')->on('users')->cascadeOnDelete();
            $table->index(['status', 'createdAt']);
            $table->index(['targetType', 'targetId']);
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('actorId', 64)->nullable();
            $table->string('action', 80);
            $table->string('targetType', 40)->nullable();
            $table->string('targetId', 64)->nullable();
            $table->jsonb('meta')->nullable();
            $table->string('ipAddress', 45)->nullable();
            $table->timestampTz('createdAt')->useCurrent();

            $table->foreign('actorId')->references('id')->on('users')->nullOnDelete();
            $table->index(['createdAt']);
            $table->index(['actorId', 'createdAt']);
            $table->index(['targetType', 'targetId']);
        });

        // Sanctum tokens. tokenable_id is a string because our users use cuid ids.
        Schema::create('personal_access_tokens', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('tokenable_type');
            $table->string('tokenable_id', 64);
            $table->string('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestampTz('last_used_at')->nullable();
            $table->timestampTz('expires_at')->nullable();
            $table->timestamps();

            $table->index(['tokenable_type', 'tokenable_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('personal_access_tokens');
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('reports');
    }
};
