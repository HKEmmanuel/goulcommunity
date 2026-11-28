<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Publications, notifications and per-user read state.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('posts', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('title', 200);
            $table->text('content');
            $table->string('image', 500)->nullable();
            // Normalised attachment list: [{url, type, name, size}]
            $table->jsonb('media')->nullable();

            $table->string('authorId', 64);
            $table->string('pageType', 20);
            $table->string('institutionId', 64)->nullable();
            $table->string('clubId', 64)->nullable();

            $table->string('type', 20)->default('NEWS');
            $table->string('status', 20)->default('DRAFT');
            $table->boolean('notifySubscribers')->default(true);
            $table->timestampTz('publishedAt')->nullable();

            $table->timestampTz('createdAt')->useCurrent();
            $table->timestampTz('updatedAt')->useCurrent();

            $table->foreign('authorId')->references('id')->on('users');
            $table->foreign('institutionId')->references('id')->on('institutions')->cascadeOnDelete();
            $table->foreign('clubId')->references('id')->on('clubs')->cascadeOnDelete();

            $table->index(['status', 'publishedAt']);
            $table->index(['institutionId', 'status']);
            $table->index(['clubId', 'status']);
            $table->index('authorId');
        });

        Schema::create('notifications', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('userId', 64);
            $table->string('postId', 64);
            $table->string('type', 20)->default('NEW_POST');
            $table->timestampTz('createdAt')->useCurrent();

            $table->foreign('userId')->references('id')->on('users')->cascadeOnDelete();
            $table->foreign('postId')->references('id')->on('posts')->cascadeOnDelete();

            $table->unique(['userId', 'postId']);
            $table->index(['userId', 'createdAt']);
        });

        Schema::create('read_receipts', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('userId', 64);
            $table->string('postId', 64);
            $table->timestampTz('readAt')->useCurrent();

            $table->foreign('userId')->references('id')->on('users')->cascadeOnDelete();
            $table->foreign('postId')->references('id')->on('posts')->cascadeOnDelete();

            $table->unique(['userId', 'postId']);
            $table->index(['userId', 'readAt']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('read_receipts');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('posts');
    }
};
