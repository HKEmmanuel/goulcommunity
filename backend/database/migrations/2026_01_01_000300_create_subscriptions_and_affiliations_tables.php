<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Independent subscriptions.
 *
 * BUSINESS RULE: following an institution never subscribes to its clubs, and
 * following a club never subscribes to its parent institution. A subscription
 * targets exactly one page, enforced by CHECK constraints added afterwards.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('userId', 64);
            $table->string('pageType', 20);
            $table->string('institutionId', 64)->nullable();
            $table->string('clubId', 64)->nullable();
            $table->timestampTz('createdAt')->useCurrent();

            $table->foreign('userId')->references('id')->on('users')->cascadeOnDelete();
            $table->foreign('institutionId')->references('id')->on('institutions')->cascadeOnDelete();
            $table->foreign('clubId')->references('id')->on('clubs')->cascadeOnDelete();

            $table->index(['userId', 'createdAt']);
            $table->index('institutionId');
            $table->index('clubId');
        });

        Schema::create('club_affiliation_requests', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('sourceClubId', 64);
            $table->string('targetType', 20)->default('CLUB');
            $table->string('targetClubId', 64)->nullable();
            $table->string('targetInstitutionId', 64)->nullable();
            $table->string('requestedById', 64);
            $table->string('status', 20)->default('PENDING');
            $table->text('message')->nullable();
            $table->text('responseNote')->nullable();
            $table->timestampTz('createdAt')->useCurrent();
            $table->timestampTz('updatedAt')->useCurrent();

            $table->foreign('sourceClubId')->references('id')->on('clubs')->cascadeOnDelete();
            $table->foreign('targetClubId')->references('id')->on('clubs')->cascadeOnDelete();
            $table->foreign('targetInstitutionId')->references('id')->on('institutions')->cascadeOnDelete();
            $table->foreign('requestedById')->references('id')->on('users')->cascadeOnDelete();

            $table->index(['sourceClubId', 'status']);
            $table->index(['targetClubId', 'status']);
            $table->index(['targetInstitutionId', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('club_affiliation_requests');
        Schema::dropIfExists('subscriptions');
    }
};
