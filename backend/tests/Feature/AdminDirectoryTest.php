<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\User;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

/**
 * The certification back-office must never present a truncated page as if it
 * were the size of the catalogue: aggregates are computed over the whole table
 * and the list is paginated.
 */
class AdminDirectoryTest extends ApiTestCase
{
    private function makeInstitution(array $attributes = []): Institution
    {
        $name = $attributes['name'] ?? 'Universite '.Str::random(8);

        return Institution::factory()->create(array_merge([
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(5)),
        ], $attributes));
    }

    public function test_aggregates_cover_the_whole_catalogue_not_the_current_page(): void
    {
        $this->makeInstitution(['name' => 'Alpha University', 'country' => 'TG', 'countryName' => 'Togo', 'city' => 'Lomé']);
        $this->makeInstitution(['name' => 'Beta University', 'country' => 'TG', 'countryName' => 'Togo', 'city' => 'Kara']);
        $this->makeInstitution(['name' => 'Gamma University', 'country' => 'FR', 'countryName' => 'France', 'city' => 'Paris', 'verificationStatus' => 'VERIFIED']);

        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $response = $this->getJson('/api/v1/admin/institutions?per_page=2')->assertOk();

        // Only two rows are returned…
        $this->assertCount(2, $response->json('institutions'));
        $this->assertSame(3, $response->json('total'));
        $this->assertSame(2, $response->json('lastPage'));

        // …but the cards describe the whole catalogue.
        $response->assertJsonPath('stats.total', 3);
        $response->assertJsonPath('stats.countries', 2);
        $response->assertJsonPath('stats.cities', 3);
        $response->assertJsonPath('stats.verified', 1);
    }

    public function test_second_page_returns_different_rows(): void
    {
        foreach (['Alpha University', 'Beta University', 'Gamma University'] as $name) {
            $this->makeInstitution(['name' => $name, 'country' => 'TG', 'countryName' => 'Togo']);
        }

        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $page1 = $this->getJson('/api/v1/admin/institutions?per_page=2&page=1')->assertOk();
        $page2 = $this->getJson('/api/v1/admin/institutions?per_page=2&page=2')->assertOk();

        $this->assertCount(2, $page1->json('institutions'));
        $this->assertCount(1, $page2->json('institutions'));
        $this->assertNotSame($page1->json('institutions.0.id'), $page2->json('institutions.0.id'));
    }

    public function test_country_and_city_filters_are_applied_by_the_server(): void
    {
        $this->makeInstitution(['name' => 'Alpha University', 'country' => 'TG', 'countryName' => 'Togo', 'city' => 'Lomé']);
        $this->makeInstitution(['name' => 'Beta University', 'country' => 'TG', 'countryName' => 'Togo', 'city' => 'Kara']);
        $this->makeInstitution(['name' => 'Gamma University', 'country' => 'FR', 'countryName' => 'France', 'city' => 'Paris']);

        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $this->getJson('/api/v1/admin/institutions?country=TG')
            ->assertOk()
            ->assertJsonPath('total', 2);

        $this->getJson('/api/v1/admin/institutions?country=TG&city=Kara')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('institutions.0.name', 'Beta University');
    }

    public function test_the_back_office_remains_closed_to_non_admins(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/v1/admin/institutions')->assertForbidden();
    }
}
