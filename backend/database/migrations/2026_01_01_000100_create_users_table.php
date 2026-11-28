<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Accounts.
 *
 * Identifiers stay opaque strings (cuid) so that data imported from the legacy
 * SQLite database keeps every primary key and foreign key unchanged.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('email')->unique();
            $table->string('username', 64)->unique();
            $table->string('passwordHash');
            $table->string('firstName', 120);
            $table->string('lastName', 120);

            $table->string('avatar', 500)->nullable();
            $table->text('bio')->nullable();
            $table->string('country', 2)->default('TG');
            $table->string('city', 120)->nullable();
            $table->string('phone', 40)->nullable();

            $table->string('systemRole', 40)->default('USER');
            $table->boolean('isActive')->default(true);
            $table->timestampTz('emailVerified')->nullable();

            // Academic / professional profile (optional)
            $table->string('school')->nullable();
            $table->string('studyDomain')->nullable();
            $table->string('specialty')->nullable();
            $table->string('degreeLevel')->nullable();
            $table->string('academicYear', 20)->nullable();
            $table->text('educations')->nullable();
            $table->text('skills')->nullable();
            $table->text('experiences')->nullable();
            $table->string('linkedinUrl', 500)->nullable();
            $table->string('githubUrl', 500)->nullable();

            $table->timestampTz('createdAt')->useCurrent();
            $table->timestampTz('updatedAt')->useCurrent();

            $table->index('systemRole');
            $table->index(['isActive', 'systemRole']);
            $table->index(['country', 'city']);
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestampTz('createdAt')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
