<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\PageType;
use App\Enums\RoleKey;
use App\Models\Club;
use App\Models\Institution;
use App\Models\User;
use App\Support\Ids;
use Laravel\Sanctum\Sanctum;

/**
 * The manager workspace must be usable by every role that legitimately works on
 * a page, without granting them the ability to delegate access.
 */
class ManagerWorkspaceTest extends ApiTestCase
{
    public function test_a_manager_without_manage_access_can_read_the_team(): void
    {
        $institution = Institution::factory()->create();
        $manager = User::factory()->create();
        $this->assignPageRole($manager, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_MANAGER);

        Sanctum::actingAs($manager);

        $response = $this->getJson("/api/v1/pages/INSTITUTION/{$institution->id}/roles")
            ->assertOk()
            ->assertJsonPath('canManageAccess', false);

        // Order of permissions is not significant.
        $this->assertContains('PUBLISH_POST', $response->json('permissions'));
    }

    public function test_a_manager_cannot_grant_access_without_manage_access(): void
    {
        $institution = Institution::factory()->create();
        $manager = User::factory()->create();
        $target = User::factory()->create();
        $this->assignPageRole($manager, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_MANAGER);

        Sanctum::actingAs($manager);

        $this->postJson("/api/v1/pages/INSTITUTION/{$institution->id}/roles", [
            'email' => $target->email,
            'roleKey' => RoleKey::INSTITUTION_COMMUNICATION->value,
        ])->assertForbidden();
    }

    public function test_manage_scope_returns_drafts_only_to_publishers(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $student = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);
        $this->postJson('/api/v1/posts', [
            'title' => 'Brouillon interne',
            'content' => 'Pas encore publié',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
            'status' => 'DRAFT',
        ])->assertCreated();

        $this->getJson("/api/v1/posts?pageType=CLUB&pageId={$club->id}&scope=manage")
            ->assertOk()
            ->assertJsonCount(1, 'posts')
            ->assertJsonPath('posts.0.status', 'DRAFT');

        // A student cannot reach the same view.
        Sanctum::actingAs($student);
        $this->getJson("/api/v1/posts?pageType=CLUB&pageId={$club->id}&scope=manage")
            ->assertForbidden();
    }

    public function test_an_anonymous_visitor_cannot_ask_for_drafts(): void
    {
        $club = Club::factory()->create();

        $this->getJson("/api/v1/posts?pageType=CLUB&pageId={$club->id}&status=DRAFT")
            ->assertForbidden();
    }

    public function test_institution_affiliation_inbox_requires_the_validation_permission(): void
    {
        $institution = Institution::factory()->create();
        $club = Club::factory()->create();
        $applicant = User::factory()->create();
        $owner = User::factory()->create();
        $manager = User::factory()->create();

        $this->assignPageRole($applicant, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);
        $this->assignPageRole($owner, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_OWNER);
        // A communication officer may publish but not validate affiliations.
        $this->assignPageRole($manager, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_COMMUNICATION);

        Sanctum::actingAs($applicant);
        $affiliationId = $this->postJson("/api/v1/clubs/{$club->id}/affiliations", [
            'targetType' => 'INSTITUTION',
            'targetId' => $institution->id,
            'message' => 'Nous souhaitons rejoindre votre établissement.',
        ])->assertCreated()->json('affiliation.id');

        // The owner sees the inbox.
        Sanctum::actingAs($owner);
        $this->getJson("/api/v1/institutions/{$institution->id}/affiliations")
            ->assertOk()
            ->assertJsonCount(1, 'pendingAffiliations');

        // The communication officer does not.
        Sanctum::actingAs($manager);
        $this->getJson("/api/v1/institutions/{$institution->id}/affiliations")->assertForbidden();

        // Accepting attaches the club to the institution.
        Sanctum::actingAs($owner);
        $this->patchJson("/api/v1/clubs/{$club->id}/affiliations/{$affiliationId}", [
            'status' => 'ACCEPTED',
        ])->assertOk();

        $this->assertSame($institution->id, $club->refresh()->institutionId);
    }

    public function test_the_applicant_cannot_accept_their_own_request(): void
    {
        $institution = Institution::factory()->create();
        $club = Club::factory()->create();
        $applicant = User::factory()->create();

        $this->assignPageRole($applicant, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($applicant);
        $affiliationId = $this->postJson("/api/v1/clubs/{$club->id}/affiliations", [
            'targetType' => 'INSTITUTION',
            'targetId' => $institution->id,
        ])->assertCreated()->json('affiliation.id');

        $this->patchJson("/api/v1/clubs/{$club->id}/affiliations/{$affiliationId}", [
            'status' => 'ACCEPTED',
        ])->assertForbidden();

        $this->assertNull($club->refresh()->institutionId);
    }
}
