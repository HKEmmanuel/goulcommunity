<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\PageType;
use App\Enums\RoleKey;
use App\Models\Club;
use App\Models\Institution;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

/**
 * BUSINESS RULE: authority is scoped to a single page, and nobody can grant
 * themselves — or anyone else — more authority than they already hold.
 */
class PagePermissionTest extends ApiTestCase
{
    public function test_a_student_cannot_publish_on_a_club(): void
    {
        $club = Club::factory()->create();
        $student = User::factory()->student()->create();
        Sanctum::actingAs($student);

        $this->postJson('/api/v1/posts', [
            'title' => 'Tentative',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->assertForbidden();
    }

    public function test_a_club_president_can_publish_on_their_club(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);

        $this->postJson('/api/v1/posts', [
            'title' => 'Publication du club',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->assertCreated();
    }

    public function test_authority_over_a_club_does_not_extend_to_its_parent_institution(): void
    {
        $institution = Institution::factory()->create();
        $club = Club::factory()->forInstitution($institution->id)->create();

        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);

        $this->postJson('/api/v1/posts', [
            'title' => 'Tentative sur l\'université',
            'content' => 'Contenu',
            'pageType' => 'INSTITUTION',
            'pageId' => $institution->id,
        ])->assertForbidden();
    }

    public function test_an_inactive_assignment_grants_nothing(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();

        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT, active: false);

        Sanctum::actingAs($president);

        $this->postJson('/api/v1/posts', [
            'title' => 'Pas encore accepté',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->assertForbidden();
    }

    public function test_a_manager_cannot_modify_their_own_rights(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);

        $this->postJson("/api/v1/pages/CLUB/{$club->id}/roles", [
            'email' => $president->email,
            'roleKey' => RoleKey::CLUB_PRESIDENT->value,
        ])->assertForbidden();

        $this->deleteJson("/api/v1/pages/CLUB/{$club->id}/roles?userId={$president->id}")
            ->assertForbidden();
    }

    public function test_a_manager_cannot_grant_a_role_with_permissions_they_do_not_hold(): void
    {
        $club = Club::factory()->create();

        // Holds MANAGE_ACCESS through an explicit extra permission, but none of
        // the publishing rights that CLUB_PRESIDENT carries.
        $delegate = User::factory()->create();
        $assignment = $this->assignPageRole($delegate, PageType::CLUB, $club->id, RoleKey::CLUB_MEMBER);
        $this->grantExtraPermission($assignment, 'MANAGE_ACCESS');

        $target = User::factory()->create();

        Sanctum::actingAs($delegate);

        $this->postJson("/api/v1/pages/CLUB/{$club->id}/roles", [
            'email' => $target->email,
            'roleKey' => RoleKey::CLUB_PRESIDENT->value,
        ])->assertForbidden();

        $this->assertDatabaseCount('user_page_roles', 1);
    }

    public function test_a_role_within_the_actor_permissions_can_be_granted(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        $target = User::factory()->create();

        Sanctum::actingAs($president);

        $this->postJson("/api/v1/pages/CLUB/{$club->id}/roles", [
            'email' => $target->email,
            'roleKey' => RoleKey::CLUB_SECRETARY->value,
        ])->assertOk();

        $this->assertDatabaseHas('user_page_roles', [
            'userId' => $target->id,
            'clubId' => $club->id,
            'isActive' => true,
        ]);

        // The new secretary can now publish.
        Sanctum::actingAs($target);
        $this->postJson('/api/v1/posts', [
            'title' => 'Compte rendu',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->assertCreated();
    }

    public function test_a_role_from_another_scope_cannot_be_granted(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        $target = User::factory()->create();
        Sanctum::actingAs($president);

        $this->postJson("/api/v1/pages/CLUB/{$club->id}/roles", [
            'email' => $target->email,
            'roleKey' => RoleKey::INSTITUTION_OWNER->value,
        ])->assertForbidden();
    }

    public function test_the_last_owner_of_a_page_cannot_be_removed(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        $admin = User::factory()->superAdmin()->create();
        Sanctum::actingAs($admin);

        $this->deleteJson("/api/v1/pages/CLUB/{$club->id}/roles?userId={$president->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('user_page_roles', ['userId' => $president->id, 'clubId' => $club->id]);
    }

    public function test_a_non_member_cannot_read_the_team(): void
    {
        $club = Club::factory()->create();
        $outsider = User::factory()->create();

        Sanctum::actingAs($outsider);

        $this->getJson("/api/v1/pages/CLUB/{$club->id}/roles")->assertForbidden();
    }

    public function test_a_manager_can_read_the_team(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);

        $this->getJson("/api/v1/pages/CLUB/{$club->id}/roles")
            ->assertOk()
            ->assertJsonCount(1, 'team')
            ->assertJsonPath('canManage', true);
    }

    public function test_publishing_an_announcement_requires_the_announcement_permission(): void
    {
        $club = Club::factory()->create();

        // Secretaries may publish posts but not announcements.
        $secretary = User::factory()->create();
        $this->assignPageRole($secretary, PageType::CLUB, $club->id, RoleKey::CLUB_SECRETARY);

        Sanctum::actingAs($secretary);

        $this->postJson('/api/v1/posts', [
            'title' => 'Annonce',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
            'type' => 'ANNOUNCEMENT',
        ])->assertForbidden();

        $this->postJson('/api/v1/posts', [
            'title' => 'Actualité',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
            'type' => 'NEWS',
        ])->assertCreated();
    }

    public function test_admin_routes_are_closed_to_non_admins(): void
    {
        $president = User::factory()->create();
        Sanctum::actingAs($president);

        $this->getJson('/api/v1/admin/stats')->assertForbidden();
        $this->getJson('/api/v1/admin/users')->assertForbidden();
    }

    public function test_only_a_super_admin_can_change_the_certification_status(): void
    {
        $institution = Institution::factory()->create();
        $owner = User::factory()->create();
        $this->assignPageRole($owner, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_OWNER);

        Sanctum::actingAs($owner);

        $this->patchJson("/api/v1/institutions/{$institution->id}", [
            'verificationStatus' => 'VERIFIED',
            'city' => 'Kara',
        ])->assertOk();

        $institution->refresh();
        $this->assertSame('UNVERIFIED', $institution->verificationStatus->value);
        $this->assertSame('Kara', $institution->city);

        $admin = User::factory()->superAdmin()->create();
        Sanctum::actingAs($admin);

        $this->patchJson("/api/v1/admin/institutions/{$institution->id}", [
            'verificationStatus' => 'VERIFIED',
        ])->assertOk();

        $this->assertSame('VERIFIED', $institution->refresh()->verificationStatus->value);
    }
}
