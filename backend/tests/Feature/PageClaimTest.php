<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ClaimStatus;
use App\Enums\PageType;
use App\Enums\RoleKey;
use App\Enums\UserRole;
use App\Models\Club;
use App\Models\Institution;
use App\Models\PageClaim;
use App\Models\User;

/**
 * Revendication de page : déclaration, file de validation, attribution du rôle.
 */
class PageClaimTest extends ApiTestCase
{
    public function test_a_student_can_claim_a_club(): void
    {
        $club = Club::factory()->create();
        $student = User::factory()->create(['systemRole' => UserRole::STUDENT]);
        $token = $student->createToken('test')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/claims', [
                'pageType' => PageType::CLUB->value,
                'pageId' => $club->id,
                'requestedRole' => RoleKey::CLUB_PRESIDENT->value,
                'jobTitle' => 'Président',
                'motivation' => 'Je préside ce club depuis 2024.',
            ])
            ->assertCreated();

        $this->assertSame(ClaimStatus::PENDING->value, $response->json('claim.status'));
        $this->assertDatabaseHas('page_claims', [
            'userId' => $student->id,
            'pageId' => $club->id,
            'status' => ClaimStatus::PENDING->value,
        ]);
    }

    public function test_a_second_pending_claim_for_the_same_page_is_refused(): void
    {
        $club = Club::factory()->create();
        $student = User::factory()->create();
        $token = $student->createToken('test')->plainTextToken;

        foreach ([1, 2] as $attempt) {
            $response = $this->withHeader('Authorization', "Bearer {$token}")
                ->postJson('/api/v1/claims', [
                    'pageType' => PageType::CLUB->value,
                    'pageId' => $club->id,
                    'requestedRole' => RoleKey::CLUB_PRESIDENT->value,
                ]);

            $attempt === 1 ? $response->assertCreated() : $response->assertStatus(409);
        }
    }

    public function test_a_regular_member_cannot_read_the_review_queue(): void
    {
        $student = User::factory()->create(['systemRole' => UserRole::STUDENT]);
        $token = $student->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/admin/claims')
            ->assertForbidden();
    }

    public function test_approving_a_claim_grants_the_page_role_and_upgrades_the_account(): void
    {
        $institution = Institution::factory()->create();
        $student = User::factory()->create(['systemRole' => UserRole::STUDENT]);
        $admin = User::factory()->create(['systemRole' => UserRole::SUPER_ADMIN]);

        $claim = PageClaim::query()->create([
            'id' => \App\Support\Ids::make(),
            'userId' => $student->id,
            'pageType' => PageType::INSTITUTION->value,
            'pageId' => $institution->id,
            'requestedRole' => RoleKey::INSTITUTION_OWNER->value,
            'status' => ClaimStatus::PENDING,
        ]);

        $token = $admin->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/admin/claims/{$claim->id}", ['decision' => ClaimStatus::APPROVED->value])
            ->assertOk()
            ->assertJsonPath('claim.status', ClaimStatus::APPROVED->value);

        $this->assertDatabaseHas('user_page_roles', [
            'userId' => $student->id,
            'pageType' => PageType::INSTITUTION->value,
            'institutionId' => $institution->id,
            'isActive' => true,
        ]);

        $this->assertSame(UserRole::INSTITUTION_ADMIN, $student->fresh()->systemRole);
    }

    public function test_rejecting_a_claim_keeps_the_account_unchanged(): void
    {
        $club = Club::factory()->create();
        $student = User::factory()->create(['systemRole' => UserRole::STUDENT]);
        $admin = User::factory()->create(['systemRole' => UserRole::SUPER_ADMIN]);

        $claim = PageClaim::query()->create([
            'id' => \App\Support\Ids::make(),
            'userId' => $student->id,
            'pageType' => PageType::CLUB->value,
            'pageId' => $club->id,
            'requestedRole' => RoleKey::CLUB_PRESIDENT->value,
            'status' => ClaimStatus::PENDING,
        ]);

        $token = $admin->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/admin/claims/{$claim->id}", [
                'decision' => ClaimStatus::REJECTED->value,
                'rejectionReason' => 'Justificatif illisible.',
            ])
            ->assertOk()
            ->assertJsonPath('claim.status', ClaimStatus::REJECTED->value);

        $this->assertSame(UserRole::STUDENT, $student->fresh()->systemRole);
        $this->assertDatabaseMissing('user_page_roles', ['userId' => $student->id]);
    }
}
