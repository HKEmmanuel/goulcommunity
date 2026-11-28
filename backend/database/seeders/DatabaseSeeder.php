<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seeds reference data only.
     *
     * No demo accounts or fake content: the real catalogue is imported from the
     * legacy database with `php artisan goul:import-legacy`, and the first
     * administrator is created with `php artisan goul:create-admin`.
     */
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            CategorySeeder::class,
        ]);
    }
}
