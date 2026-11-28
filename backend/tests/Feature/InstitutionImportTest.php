<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;

/**
 * CSV import of institutions, from the certification back-office.
 *
 * The import must be predictable: duplicates skipped (or updated on demand),
 * invalid lines reported individually, and a dry run that writes nothing.
 */
class InstitutionImportTest extends ApiTestCase
{
    private function csv(string $content): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('universites.csv', $content);
    }

    public function test_admin_can_import_institutions_from_a_csv(): void
    {
        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $content = implode("\n", [
            'nom;sigle;pays;ville;site web;annee de fondation',
            'Institut Superieur de Technologie;IST;BJ;Cotonou;https://ist.example;1999',
            'Universite du Sahel;US;NE;Niamey;https://sahel.example;2005',
        ]);

        $response = $this->post('/api/v1/admin/institutions/import', [
            'file' => $this->csv($content),
        ], ['Accept' => 'application/json']);

        $response->assertOk();
        $this->assertSame(2, $response->json('report.created'));
        $this->assertSame(0, $response->json('report.skipped'));
        $this->assertSame([], $response->json('report.errors'));

        $this->assertDatabaseCount('institutions', 2);

        $created = Institution::query()->where('name', 'Institut Superieur de Technologie')->firstOrFail();
        $this->assertSame('BJ', $created->country);
        $this->assertSame('AF', $created->continent);
        $this->assertSame('Cotonou', $created->city);
        $this->assertSame(1999, $created->foundedYear);
        $this->assertNotNull($created->searchText);
        $this->assertStringEndsWith('-bj', $created->slug);
    }

    public function test_duplicates_are_skipped_then_updated_on_request(): void
    {
        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $content = "name,country,city\nUniversite de Lome,TG,Lome\n";

        $this->post('/api/v1/admin/institutions/import', ['file' => $this->csv($content)], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('report.created', 1);

        // Second run: same (name, country) → skipped, no duplicate.
        $this->post('/api/v1/admin/institutions/import', ['file' => $this->csv($content)], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('report.created', 0)
            ->assertJsonPath('report.skipped', 1);

        $this->assertDatabaseCount('institutions', 1);

        // With update_existing, the same line refreshes the fields.
        $updated = "name,country,city,website\nUniversite de Lome,TG,Lome,https://univ-lome.tg\n";

        $this->post('/api/v1/admin/institutions/import', [
            'file' => $this->csv($updated),
            'update_existing' => '1',
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('report.updated', 1)
            ->assertJsonPath('report.created', 0);

        $this->assertDatabaseCount('institutions', 1);
        $this->assertSame('https://univ-lome.tg', Institution::query()->first()->website);
    }

    public function test_invalid_lines_are_reported_without_losing_the_valid_ones(): void
    {
        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $content = implode("\n", [
            'name,country,city',
            'Universite Valide,TG,Lome',
            'X,FR,Paris',
            'Universite Inconnue,ZZ,Paris',
        ]);

        $response = $this->post('/api/v1/admin/institutions/import', [
            'file' => $this->csv($content),
        ], ['Accept' => 'application/json']);

        $response->assertOk();
        $this->assertSame(1, $response->json('report.created'));
        $this->assertCount(2, $response->json('report.errors'));
        $this->assertSame(3, $response->json('report.errors.0.line'));
        $this->assertSame(4, $response->json('report.errors.1.line'));
        $this->assertDatabaseCount('institutions', 1);
    }

    public function test_a_duplicate_is_detected_by_acronym_when_the_name_differs(): void
    {
        // The directory already holds the institution under its short name.
        Institution::factory()->create([
            'name' => 'ESGIS Togo',
            'country' => 'TG',
            'countryName' => 'Togo',
        ]);

        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $content = implode("\n", [
            'name,acronym,country',
            '"Ecole Superieure de Gestion, d\'Informatique et des Sciences (ESGIS)",ESGIS,TG',
            'Tout Autre Institut,TAI,TG',
        ]);

        $this->post('/api/v1/admin/institutions/import', [
            'file' => $this->csv($content),
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('report.created', 1)
            ->assertJsonPath('report.skipped', 1);

        $this->assertDatabaseCount('institutions', 2);
        $this->assertDatabaseMissing('institutions', ['name' => "Ecole Superieure de Gestion, d'Informatique et des Sciences (ESGIS)"]);
    }

    public function test_a_similar_name_is_reported_instead_of_duplicated(): void
    {
        Institution::factory()->create([
            'name' => 'Knowbridge University Institute (Sokodé)',
            'country' => 'TG',
            'countryName' => 'Togo',
        ]);

        Sanctum::actingAs(User::factory()->superAdmin()->create());

        // Même nom sans la parenthèse finale : doublon probable, pas une création.
        $response = $this->post('/api/v1/admin/institutions/import', [
            'file' => $this->csv("name,country\nKnowbridge University Institute,TG\n"),
        ], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonPath('report.created', 0)
            ->assertJsonPath('report.similar', 1);

        $this->assertStringContainsString(
            'Knowbridge University Institute (Sokodé)',
            $response->json('report.warnings.0.message')
        );

        $this->assertDatabaseCount('institutions', 1);
    }

    public function test_a_similar_name_can_be_forced(): void
    {
        Institution::factory()->create([
            'name' => 'Knowbridge University Institute (Sokodé)',
            'country' => 'TG',
            'countryName' => 'Togo',
        ]);

        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $this->post('/api/v1/admin/institutions/import', [
            'file' => $this->csv("name,country\nKnowbridge University Institute,TG\n"),
            'force_similar' => '1',
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('report.created', 1)
            ->assertJsonPath('report.similar', 0);

        $this->assertDatabaseCount('institutions', 2);
    }

    public function test_two_distinct_entities_sharing_a_name_are_both_imported(): void
    {
        // « … (ESPC) » et « … (ESPC-Kara) » sont deux établissements différents :
        // le nom de base est identique mais les deux portent une parenthèse.
        Institution::factory()->create([
            'name' => 'Ecole Supérieure des Ponts et Chaussées (ESPC)',
            'country' => 'TG',
            'countryName' => 'Togo',
        ]);

        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $this->post('/api/v1/admin/institutions/import', [
            'file' => $this->csv("name,country\nEcole supérieure des Ponts et Chaussées (ESPC-Kara),TG\n"),
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('report.created', 1)
            ->assertJsonPath('report.similar', 0);

        $this->assertDatabaseCount('institutions', 2);
    }

    public function test_a_dry_run_writes_nothing(): void
    {
        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $this->post('/api/v1/admin/institutions/import', [
            'file' => $this->csv("name,country\nUniversite Test,TG\n"),
            'dry_run' => '1',
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('dryRun', true)
            ->assertJsonPath('report.created', 1);

        $this->assertDatabaseCount('institutions', 0);
    }

    public function test_a_file_without_a_name_column_is_rejected(): void
    {
        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $this->post('/api/v1/admin/institutions/import', [
            'file' => $this->csv("ville,pays\nLome,TG\n"),
        ], ['Accept' => 'application/json'])->assertStatus(422);
    }

    public function test_only_an_admin_can_import(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->post('/api/v1/admin/institutions/import', [
            'file' => $this->csv("name,country\nUniversite Test,TG\n"),
        ], ['Accept' => 'application/json'])->assertForbidden();
    }
}
