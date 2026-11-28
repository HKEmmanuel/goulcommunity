<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Club;
use App\Models\Institution;

/**
 * A club attached to an establishment inherits its location.
 *
 * Clubs created in the prototype have no country/city of their own; without the
 * parent institution's location they could not be filtered by country, city or
 * continent, and their cards showed no flag.
 */
class ClubLocationTest extends ApiTestCase
{
    public function test_a_club_exposes_the_location_of_its_institution(): void
    {
        $institution = Institution::factory()->create([
            'name' => 'ESGIS Togo',
            'country' => 'TG',
            'countryName' => 'Togo',
            'city' => 'Lomé',
            'continent' => 'AF',
        ]);

        Club::factory()->forInstitution($institution->id)->create([
            'name' => 'Club Informatique ESGIS',
            'country' => null,
            'city' => null,
        ]);

        $response = $this->getJson('/api/v1/clubs')->assertOk();

        $response->assertJsonPath('clubs.0.institution.country', 'TG');
        $response->assertJsonPath('clubs.0.institution.city', 'Lomé');
    }

    public function test_an_independent_club_keeps_its_own_location(): void
    {
        Club::factory()->create([
            'name' => 'Club Independant',
            'country' => 'BJ',
            'city' => 'Cotonou',
        ]);

        $this->getJson('/api/v1/clubs')
            ->assertOk()
            ->assertJsonPath('clubs.0.country', 'BJ')
            ->assertJsonPath('clubs.0.institution', null);
    }
}
