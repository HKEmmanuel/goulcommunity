<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\CategoryType;
use App\Models\Category;
use App\Support\Ids;
use Illuminate\Database\Seeder;

/**
 * Reference categories for the directory.
 *
 * Only inserted when missing (matched by slug), so a re-run never duplicates
 * categories that were imported from the legacy database.
 */
class CategorySeeder extends Seeder
{
    private const CATEGORIES = [
        // Institutions
        ['name' => 'Université publique', 'slug' => 'universite-publique', 'type' => 'INSTITUTION', 'color' => '#2563eb'],
        ['name' => 'Université privée', 'slug' => 'universite-privee', 'type' => 'INSTITUTION', 'color' => '#7c3aed'],
        ['name' => 'Grande école', 'slug' => 'grande-ecole', 'type' => 'INSTITUTION', 'color' => '#0891b2'],
        ['name' => 'Institut supérieur', 'slug' => 'institut-superieur', 'type' => 'INSTITUTION', 'color' => '#0d9488'],

        // Clubs
        ['name' => 'Technologie', 'slug' => 'technologie', 'type' => 'CLUB', 'color' => '#2563eb'],
        ['name' => 'Entrepreneuriat', 'slug' => 'entrepreneuriat', 'type' => 'CLUB', 'color' => '#ea580c'],
        ['name' => 'Sport', 'slug' => 'sport', 'type' => 'CLUB', 'color' => '#16a34a'],
        ['name' => 'Culture', 'slug' => 'culture', 'type' => 'CLUB', 'color' => '#db2777'],
        ['name' => 'Robotique', 'slug' => 'robotique', 'type' => 'CLUB', 'color' => '#4f46e5'],
        ['name' => 'Débat & leadership', 'slug' => 'debat-leadership', 'type' => 'CLUB', 'color' => '#b45309'],
    ];

    public function run(): void
    {
        foreach (self::CATEGORIES as $category) {
            Category::query()->firstOrCreate(
                ['slug' => $category['slug']],
                [
                    'id' => Ids::make(),
                    'name' => $category['name'],
                    'type' => CategoryType::from($category['type']),
                    'color' => $category['color'],
                ]
            );
        }
    }
}
