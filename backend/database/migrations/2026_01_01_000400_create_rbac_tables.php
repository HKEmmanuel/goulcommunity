<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Role Based Access Control, scoped per page.
 *
 * A user's authority over a page is expressed by a UserPageRole row: a role
 * (carrying baseline permissions) optionally extended with extra permissions,
 * attached to exactly one institution OR one club.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('roles', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('key', 60)->unique();
            $table->string('name', 160);
            $table->text('description')->nullable();
            // Scope of the role: INSTITUTION | CLUB | GLOBAL
            $table->string('scope', 20)->default('CLUB');
        });

        Schema::create('permissions', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('key', 60)->unique();
            $table->string('name', 160);
            $table->text('description')->nullable();
        });

        Schema::create('role_permissions', function (Blueprint $table) {
            $table->string('roleId', 64);
            $table->string('permissionId', 64);

            $table->primary(['roleId', 'permissionId']);
            $table->foreign('roleId')->references('id')->on('roles')->cascadeOnDelete();
            $table->foreign('permissionId')->references('id')->on('permissions')->cascadeOnDelete();
        });

        Schema::create('user_page_roles', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('userId', 64);
            $table->string('roleId', 64);
            $table->string('pageType', 20);
            $table->string('institutionId', 64)->nullable();
            $table->string('clubId', 64)->nullable();
            $table->string('invitedById', 64)->nullable();
            $table->timestampTz('acceptedAt')->nullable();
            $table->boolean('isActive')->default(false);
            $table->timestampTz('createdAt')->useCurrent();
            $table->timestampTz('updatedAt')->useCurrent();

            $table->foreign('userId')->references('id')->on('users')->cascadeOnDelete();
            $table->foreign('roleId')->references('id')->on('roles');
            $table->foreign('institutionId')->references('id')->on('institutions')->cascadeOnDelete();
            $table->foreign('clubId')->references('id')->on('clubs')->cascadeOnDelete();
            $table->foreign('invitedById')->references('id')->on('users')->nullOnDelete();

            $table->index(['userId', 'pageType', 'isActive']);
            $table->index(['institutionId', 'isActive']);
            $table->index(['clubId', 'isActive']);
        });

        Schema::create('user_page_role_permissions', function (Blueprint $table) {
            $table->string('userPageRoleId', 64);
            $table->string('permissionId', 64);

            $table->primary(['userPageRoleId', 'permissionId']);
            $table->foreign('userPageRoleId')->references('id')->on('user_page_roles')->cascadeOnDelete();
            $table->foreign('permissionId')->references('id')->on('permissions')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_page_role_permissions');
        Schema::dropIfExists('user_page_roles');
        Schema::dropIfExists('role_permissions');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('roles');
    }
};
