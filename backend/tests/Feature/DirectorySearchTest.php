<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Institution;
use Illuminate\Support\Str;

/**
 * The directory must stay usable with tens of thousands of institutions: search
 * is accent-insensitive, filters and pagination are executed by the database.
 */
class DirectorySearchTest extends ApiTestCase
{
    private function makeInstitution(array $attributes = []): Institution
    {
        $name = $attributes['name'] ?? 'Universite '.Str::random(8);

        return Institution::factory()->create(array_merge([
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(5)),
        ], $attributes));
    }

    public function test_search_ignores_accents_and_case(): void
    {
        $this->makeInstitution([
            'name' => 'Université de Lomé',
            'country' => 'TG',
            'countryName' => 'Togo',
            'city' => 'Lomé',
        ]);

        $this->makeInstitution([
            'name' => 'Université de Kara',
            'country' => 'TG',
            'countryName' => 'Togo',
            'city' => 'Kara',
        ]);

        $this->getJson('/api/v1/institutions?q='.urlencode('Universite de Lome'))
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('institutions.0.name', 'Université de Lomé');
    }

    public function test_search_matches_acronyms_and_aliases(): void
    {
        $institution = $this->makeInstitution([
            'name' => 'Ecole Superieure de Gestion',
            'acronym' => 'ESGIS',
            'country' => 'TG',
            'countryName' => 'Togo',
        ]);

        $institution->aliases = json_encode(['Institut Superieur de Gestion']);
        $institution->save();

        $this->getJson('/api/v1/institutions?q=ESGIS')
            ->assertOk()
            ->assertJsonPath('total', 1);

        $this->getJson('/api/v1/institutions?q='.urlencode('Institut Superieur de Gestion'))
            ->assertOk()
            ->assertJsonPath('total', 1);
    }

    public function test_results_are_ranked_with_prefix_matches_first(): void
    {
        $this->makeInstitution(['name' => 'University of Kara', 'country' => 'TG', 'countryName' => 'Togo']);
        $this->makeInstitution(['name' => 'Kara University', 'country' => 'TG', 'countryName' => 'Togo']);

        $response = $this->getJson('/api/v1/institutions?q=Kara&sort=name')->assertOk();

        $this->assertSame('Kara University', $response->json('institutions.0.name'));
    }

    public function test_country_and_type_filters_are_applied(): void
    {
        $this->makeInstitution(['name' => 'Universite du Togo', 'country' => 'TG', 'countryName' => 'Togo', 'type' => 'UNIVERSITE_PUBLIQUE']);
        $this->makeInstitution(['name' => 'Universite de France', 'country' => 'FR', 'countryName' => 'France', 'type' => 'GRANDE_ECOLE']);
        $this->makeInstitution(['name' => 'Institut du Togo', 'country' => 'TG', 'countryName' => 'Togo', 'type' => 'ETABLISSEMENT_SUPERIEUR']);

        $this->getJson('/api/v1/institutions?country=TG')
            ->assertOk()
            ->assertJsonPath('total', 2);

        $this->getJson('/api/v1/institutions?country=TG&type=UNIVERSITE_PUBLIQUE')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('institutions.0.name', 'Universite du Togo');
    }

    public function test_pagination_is_executed_server_side(): void
    {
        for ($i = 1; $i <= 25; $i++) {
            $this->makeInstitution([
                'name' => sprintf('Universite %02d', $i),
                'country' => 'TG',
                'countryName' => 'Togo',
            ]);
        }

        $page1 = $this->getJson('/api/v1/institutions?per_page=10&page=1&sort=name')->assertOk();
        $page3 = $this->getJson('/api/v1/institutions?per_page=10&page=3&sort=name')->assertOk();

        $page1->assertJsonPath('total', 25)->assertJsonPath('perPage', 10);
        $this->assertCount(10, $page1->json('institutions'));
        $this->assertCount(5, $page3->json('institutions'));
        $this->assertNotSame($page1->json('institutions.0.id'), $page3->json('institutions.0.id'));
    }

    public function test_facets_expose_countries_types_and_total(): void
    {
        $this->makeInstitution(['name' => 'Alpha University', 'country' => 'TG', 'countryName' => 'Togo', 'type' => 'UNIVERSITE_PUBLIQUE']);
        $this->makeInstitution(['name' => 'Beta University', 'country' => 'TG', 'countryName' => 'Togo', 'type' => 'UNIVERSITE_PUBLIQUE']);
        $this->makeInstitution(['name' => 'Gamma University', 'country' => 'FR', 'countryName' => 'France', 'type' => 'GRANDE_ECOLE']);

        $response = $this->getJson('/api/v1/institutions/facets')->assertOk();

        $response->assertJsonPath('total', 3);

        $countries = collect($response->json('countries'))->keyBy('code');
        $this->assertSame(2, $countries['TG']['count']);
        $this->assertSame(1, $countries['FR']['count']);

        $types = collect($response->json('types'))->keyBy('code');
        $this->assertSame(2, $types['UNIVERSITE_PUBLIQUE']['count']);
    }

    public function test_program_level_filter_matches_the_programmes_column(): void
    {
        $this->makeInstitution([
            'name' => 'Ecole Superieure de Gestion',
            'country' => 'TG',
            'countryName' => 'Togo',
            'programs' => json_encode(['Master Systèmes d\'Information', 'Licence Informatique']),
        ]);

        $this->makeInstitution([
            'name' => 'Institut Technique',
            'country' => 'TG',
            'countryName' => 'Togo',
            'programs' => json_encode(['BTS Électrotechnique']),
        ]);

        $this->getJson('/api/v1/institutions?program=master')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('institutions.0.name', 'Ecole Superieure de Gestion');

        // Accents and casing must not matter here either.
        $this->getJson('/api/v1/institutions?program='.urlencode('Ingénieur'))
            ->assertOk()
            ->assertJsonPath('total', 0);
    }

    public function test_domain_filter_matches_the_domains_column(): void
    {
        $this->makeInstitution([
            'name' => 'Universite Numerique',
            'country' => 'TG',
            'countryName' => 'Togo',
            'domains' => json_encode(['Informatique & Réseaux', 'Management']),
        ]);

        $this->makeInstitution([
            'name' => 'Universite Agronomique',
            'country' => 'TG',
            'countryName' => 'Togo',
            'domains' => json_encode(['Agronomie']),
        ]);

        $this->getJson('/api/v1/institutions?domain='.urlencode('Informatique'))
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('institutions.0.name', 'Universite Numerique');
    }

    public function test_facets_expose_domains(): void
    {
        $this->makeInstitution([
            'name' => 'Universite A',
            'country' => 'TG',
            'countryName' => 'Togo',
            'domains' => json_encode(['Informatique', 'Droit']),
        ]);

        $this->makeInstitution([
            'name' => 'Universite B',
            'country' => 'TG',
            'countryName' => 'Togo',
            'domains' => json_encode(['Informatique']),
        ]);

        $response = $this->getJson('/api/v1/institutions/facets')->assertOk();
        $domains = collect($response->json('domains'))->keyBy('name');

        $this->assertSame(2, $domains['Informatique']['count']);
        $this->assertSame(1, $domains['Droit']['count']);
    }

    public function test_verified_filter_only_returns_certified_institutions(): void
    {
        $this->makeInstitution(['name' => 'Certified University', 'country' => 'TG', 'verificationStatus' => 'VERIFIED']);
        $this->makeInstitution(['name' => 'Pending University', 'country' => 'TG', 'verificationStatus' => 'UNVERIFIED']);

        $this->getJson('/api/v1/institutions?verified=1')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('institutions.0.name', 'Certified University');
    }

    public function test_centre_de_formation_is_a_supported_institution_type(): void
    {
        $this->makeInstitution([
            'name' => 'Centre de Formation Professionnelle',
            'country' => 'TG',
            'countryName' => 'Togo',
            'type' => 'CENTRE_FORMATION',
        ]);

        $this->makeInstitution([
            'name' => 'Universite Publique',
            'country' => 'TG',
            'countryName' => 'Togo',
            'type' => 'UNIVERSITE_PUBLIQUE',
        ]);

        $this->getJson('/api/v1/institutions?type=CENTRE_FORMATION')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('institutions.0.type', 'CENTRE_FORMATION');
    }

    public function test_cities_endpoint_returns_only_the_cities_of_the_requested_country(): void
    {
        $this->makeInstitution(['name' => 'Universite de Lome', 'country' => 'TG', 'countryName' => 'Togo', 'city' => 'Lomé']);
        $this->makeInstitution(['name' => 'Ecole de Lome', 'country' => 'TG', 'countryName' => 'Togo', 'city' => 'Lomé']);
        $this->makeInstitution(['name' => 'Universite de Kara', 'country' => 'TG', 'countryName' => 'Togo', 'city' => 'Kara']);
        $this->makeInstitution(['name' => 'Universite de Paris', 'country' => 'FR', 'countryName' => 'France', 'city' => 'Paris']);

        $response = $this->getJson('/api/v1/institutions/cities?country=TG')->assertOk();
        $cities = collect($response->json('cities'))->keyBy('name');

        $this->assertCount(2, $cities);
        $this->assertSame(2, $cities['Lomé']['count']);
        $this->assertSame(1, $cities['Kara']['count']);
        $this->assertFalse($cities->has('Paris'));

        // Without a country, every city is returned.
        $all = $this->getJson('/api/v1/institutions/cities')->assertOk();
        $this->assertCount(3, $all->json('cities'));
    }

    public function test_continent_filters_and_aggregates(): void
    {
        $this->makeInstitution(['name' => 'Universite de Lome', 'country' => 'TG', 'countryName' => 'Togo', 'continent' => 'AF']);
        $this->makeInstitution(['name' => 'Universite de Paris', 'country' => 'FR', 'countryName' => 'France', 'continent' => 'EU']);
        $this->makeInstitution(['name' => 'University of Hong Kong', 'country' => 'HK', 'countryName' => 'Hong Kong', 'continent' => 'AS']);

        // Filter by continent.
        $this->getJson('/api/v1/institutions?continent=AF')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('institutions.0.name', 'Universite de Lome');

        // A continent restricts the country: the two are combined.
        $this->getJson('/api/v1/institutions?continent=EU&country=FR')
            ->assertOk()
            ->assertJsonPath('total', 1);

        $this->getJson('/api/v1/institutions?continent=EU&country=TG')
            ->assertOk()
            ->assertJsonPath('total', 0);

        // Facets expose the continent of each country and the totals per continent.
        $response = $this->getJson('/api/v1/institutions/facets')->assertOk();
        $continents = collect($response->json('continents'))->keyBy('code');

        $this->assertSame(1, $continents['AF']['count']);
        $this->assertSame('Afrique', $continents['AF']['name']);
        $this->assertSame('Asie', $continents['AS']['name']);

        $countries = collect($response->json('countries'))->keyBy('code');
        $this->assertSame('AS', $countries['HK']['continent']);
    }

    public function test_facets_expose_country_names_including_territories(): void
    {
        $this->makeInstitution(['name' => 'University of Hong Kong', 'country' => 'HK', 'countryName' => 'Hong Kong']);
        $this->makeInstitution(['name' => 'Universite de Paris', 'country' => 'FR', 'countryName' => 'France']);

        $response = $this->getJson('/api/v1/institutions/facets')->assertOk();
        $countries = collect($response->json('countries'))->keyBy('code');

        // Territories are real data even though they are not sovereign states.
        $this->assertSame('Hong Kong', $countries['HK']['name']);
        $this->assertSame('France', $countries['FR']['name']);
    }

    public function test_cities_endpoint_supports_a_continent_scope(): void
    {
        $this->makeInstitution(['name' => 'Universite de Lome', 'country' => 'TG', 'continent' => 'AF', 'city' => 'Lomé']);
        $this->makeInstitution(['name' => 'Universite de Kara', 'country' => 'TG', 'continent' => 'AF', 'city' => 'Kara']);
        $this->makeInstitution(['name' => 'Universite de Paris', 'country' => 'FR', 'continent' => 'EU', 'city' => 'Paris']);

        $response = $this->getJson('/api/v1/institutions/cities?continent=AF')->assertOk();
        $cities = collect($response->json('cities'))->keyBy('name');

        $response->assertJsonPath('continent', 'AF');
        $this->assertCount(2, $cities);
        $this->assertFalse($cities->has('Paris'));

        // A country is narrower than a continent: it wins when both are given.
        $narrow = $this->getJson('/api/v1/institutions/cities?continent=AF&country=FR')->assertOk();
        $narrowCities = collect($narrow->json('cities'))->keyBy('name');
        $this->assertTrue($narrowCities->has('Paris'));
        $this->assertFalse($narrowCities->has('Lomé'));
    }

    public function test_inactive_institutions_are_hidden_from_the_directory(): void
    {
        $this->makeInstitution(['name' => 'Active University', 'country' => 'TG', 'countryName' => 'Togo']);
        $this->makeInstitution(['name' => 'Closed University', 'country' => 'TG', 'countryName' => 'Togo', 'isActive' => false]);

        $this->getJson('/api/v1/institutions?country=TG')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('institutions.0.name', 'Active University');
    }

    public function test_an_institution_can_be_fetched_by_slug(): void
    {
        $institution = $this->makeInstitution([
            'name' => 'Universite de Lomé',
            'slug' => 'universite-de-lome-tg',
            'country' => 'TG',
            'countryName' => 'Togo',
        ]);

        $this->getJson('/api/v1/institutions/universite-de-lome-tg')
            ->assertOk()
            ->assertJsonPath('institution.id', $institution->id)
            ->assertJsonPath('institution.countryName', 'Togo');
    }
}
