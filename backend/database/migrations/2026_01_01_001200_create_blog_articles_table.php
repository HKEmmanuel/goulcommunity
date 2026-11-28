<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Articles du blog éditorial.
 *
 * Volontairement séparés de `posts` : une publication appartient à une page
 * (établissement ou club), notifie ses abonnés et disparaît avec elle ; un
 * article de blog appartient à la plateforme, a un auteur, un slug public et une
 * durée de vie propre.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('blog_articles', function (Blueprint $table) {
            $table->string('id', 40)->primary();
            $table->string('slug', 220)->unique();
            $table->string('title', 220);
            $table->string('excerpt', 400)->nullable();
            $table->text('content');
            $table->string('coverImage', 500)->nullable();
            $table->string('category', 60)->nullable();
            $table->jsonb('tags')->nullable();
            $table->string('status', 20)->default('DRAFT');
            $table->string('authorId', 40);
            $table->timestamp('publishedAt')->nullable();
            $table->unsignedInteger('viewCount')->default(0);
            $table->timestamp('createdAt')->useCurrent();
            $table->timestamp('updatedAt')->useCurrent();

            $table->foreign('authorId')->references('id')->on('users')->onDelete('cascade');
            $table->index(['status', 'publishedAt']);
            $table->index('category');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('blog_articles');
    }
};
