<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Directories: categories, institutions and clubs.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('name', 120);
            $table->string('slug', 160)->unique();
            $table->string('type', 20);
            $table->text('description')->nullable();
            $table->string('color', 32)->nullable();
            $table->timestampTz('createdAt')->useCurrent();

            $table->index('type');
        });

        Schema::create('institutions', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('name', 200);
            $table->string('slug', 200)->unique();
            $table->string('logo', 500)->nullable();
            $table->string('coverImage', 500)->nullable();
            $table->text('description')->nullable();
            $table->text('longDescription')->nullable();

            $table->string('type', 60)->nullable();
            $table->string('motto', 300)->nullable();
            $table->integer('foundedYear')->nullable();
            $table->text('accreditations')->nullable();
            $table->text('campusList')->nullable();
            $table->text('faculties')->nullable();

            $table->text('address')->nullable();
            $table->string('city', 120)->nullable();
            $table->string('country', 2)->default('TG');
            $table->string('phone', 40)->nullable();
            $table->string('email')->nullable();
            $table->string('website', 300)->nullable();
            $table->text('socialLinks')->nullable();
            $table->text('programs')->nullable();
            $table->text('domains')->nullable();

            $table->string('verificationStatus', 20)->default('UNVERIFIED');
            $table->boolean('isActive')->default(true);
            $table->string('categoryId', 64)->nullable();
            $table->integer('subscriberCount')->default(0);

            $table->timestampTz('createdAt')->useCurrent();
            $table->timestampTz('updatedAt')->useCurrent();

            $table->foreign('categoryId')->references('id')->on('categories')->nullOnDelete();
            $table->index(['isActive', 'verificationStatus']);
            $table->index(['country', 'city']);
            $table->index('categoryId');
            $table->index('name');
        });

        Schema::create('clubs', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('name', 200);
            $table->string('slug', 200)->unique();
            $table->string('logo', 500)->nullable();
            $table->string('coverImage', 500)->nullable();
            $table->text('description')->nullable();
            $table->text('longDescription')->nullable();

            $table->string('motto', 300)->nullable();
            $table->string('foundedYear', 20)->nullable();
            $table->string('meetingPlace', 200)->nullable();
            $table->string('meetingSchedule', 200)->nullable();
            $table->string('membershipFee', 120)->nullable();
            $table->string('targetAudience', 300)->nullable();
            $table->string('registrationNumber', 120)->nullable();

            $table->string('categoryId', 64)->nullable();
            $table->string('institutionId', 64)->nullable();
            $table->string('parentClubId', 64)->nullable();

            $table->boolean('isOfficial')->default(false);
            $table->string('verificationStatus', 20)->default('UNVERIFIED');
            $table->boolean('isActive')->default(true);

            $table->string('country', 2)->nullable();
            $table->string('city', 120)->nullable();
            $table->string('phone', 40)->nullable();
            $table->string('email')->nullable();
            $table->string('website', 300)->nullable();
            $table->text('socialLinks')->nullable();
            $table->integer('subscriberCount')->default(0);

            $table->timestampTz('createdAt')->useCurrent();
            $table->timestampTz('updatedAt')->useCurrent();

            $table->foreign('categoryId')->references('id')->on('categories')->nullOnDelete();
            $table->foreign('institutionId')->references('id')->on('institutions')->nullOnDelete();
            // The self-referencing FK on parentClubId is added in a later
            // migration: PostgreSQL rejects it inside the CREATE TABLE statement
            // because the primary key is not visible yet.

            $table->index(['isActive', 'verificationStatus']);
            $table->index('institutionId');
            $table->index('categoryId');
            $table->index('parentClubId');
            $table->index('city');
            $table->index('name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clubs');
        Schema::dropIfExists('institutions');
        Schema::dropIfExists('categories');
    }
};
