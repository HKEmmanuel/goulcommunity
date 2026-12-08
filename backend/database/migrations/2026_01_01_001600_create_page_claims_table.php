<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Revendications de page : un utilisateur déclare représenter un club ou un
 * établissement, un modérateur valide, le rôle de page est alors accordé.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('page_claims', function (Blueprint $table) {
            $table->string('id', 40)->primary();
            $table->string('userId', 40);
            $table->string('pageType', 20);
            $table->string('pageId', 40);
            $table->string('requestedRole', 40);
            $table->string('jobTitle', 120)->nullable();
            $table->text('motivation')->nullable();
            $table->string('proofUrl', 500)->nullable();
            $table->string('status', 20)->default('PENDING');
            $table->string('reviewedById', 40)->nullable();
            $table->timestamp('reviewedAt')->nullable();
            $table->string('rejectionReason', 500)->nullable();
            $table->timestamp('createdAt')->useCurrent();
            $table->timestamp('updatedAt')->useCurrent();

            $table->foreign('userId')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('reviewedById')->references('id')->on('users')->nullOnDelete();
            $table->index(['pageType', 'pageId', 'status']);
            $table->index(['status', 'createdAt']);
            $table->index(['userId', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('page_claims');
    }
};
