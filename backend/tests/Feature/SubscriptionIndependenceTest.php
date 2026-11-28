<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Club;
use App\Models\Institution;
use App\Models\Subscription;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

/**
 * BUSINESS RULE: following an institution and following a club are independent.
 */
class SubscriptionIndependenceTest extends ApiTestCase
{
    public function test_following_an_institution_does_not_follow_its_clubs(): void
    {
        $institution = Institution::factory()->create();
        $club = Club::factory()->forInstitution($institution->id)->create();

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/subscriptions', [
            'pageType' => 'INSTITUTION',
            'pageId' => $institution->id,
        ])->assertCreated();

        $this->assertDatabaseCount('subscriptions', 1);
        $this->assertDatabaseMissing('subscriptions', ['clubId' => $club->id]);
        $this->assertSame(1, $institution->refresh()->subscriberCount);
        $this->assertSame(0, $club->refresh()->subscriberCount);
    }

    public function test_a_club_can_be_followed_independently_of_its_institution(): void
    {
        $institution = Institution::factory()->create();
        $club = Club::factory()->forInstitution($institution->id)->create();

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/subscriptions', [
            'pageType' => 'INSTITUTION',
            'pageId' => $institution->id,
        ])->assertCreated();

        $this->postJson('/api/v1/subscriptions', [
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->assertCreated();

        $this->assertDatabaseCount('subscriptions', 2);
        $this->assertSame(1, $institution->refresh()->subscriberCount);
        $this->assertSame(1, $club->refresh()->subscriberCount);
    }

    public function test_duplicate_subscription_is_idempotent(): void
    {
        $institution = Institution::factory()->create();
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $payload = ['pageType' => 'INSTITUTION', 'pageId' => $institution->id];

        $this->postJson('/api/v1/subscriptions', $payload)->assertCreated();
        $this->postJson('/api/v1/subscriptions', $payload)
            ->assertOk()
            ->assertJsonPath('message', 'Déjà abonné');

        // The database itself enforces uniqueness, not just the controller.
        $this->assertDatabaseCount('subscriptions', 1);
        $this->assertSame(1, $institution->refresh()->subscriberCount);
    }

    public function test_unsubscribe_removes_the_subscription_and_decrements_the_counter(): void
    {
        $institution = Institution::factory()->create(['subscriberCount' => 5]);
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        Subscription::query()->create([
            'id' => 'csub'.str_repeat('a', 20),
            'userId' => $user->id,
            'pageType' => 'INSTITUTION',
            'institutionId' => $institution->id,
        ]);

        $this->deleteJson('/api/v1/subscriptions?pageType=INSTITUTION&pageId='.$institution->id)
            ->assertOk();

        $this->assertDatabaseCount('subscriptions', 0);
        $this->assertSame(4, $institution->refresh()->subscriberCount);
    }

    public function test_subscriber_counter_never_goes_negative(): void
    {
        $institution = Institution::factory()->create(['subscriberCount' => 0]);
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        Subscription::query()->create([
            'id' => 'csub'.str_repeat('b', 20),
            'userId' => $user->id,
            'pageType' => 'INSTITUTION',
            'institutionId' => $institution->id,
        ]);

        $this->deleteJson('/api/v1/subscriptions?pageType=INSTITUTION&pageId='.$institution->id)
            ->assertOk();

        $this->assertSame(0, $institution->refresh()->subscriberCount);
    }

    public function test_subscribing_requires_authentication(): void
    {
        $institution = Institution::factory()->create();

        $this->postJson('/api/v1/subscriptions', [
            'pageType' => 'INSTITUTION',
            'pageId' => $institution->id,
        ])->assertUnauthorized();
    }

    public function test_cannot_subscribe_to_an_inactive_page(): void
    {
        $institution = Institution::factory()->create(['isActive' => false]);
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/subscriptions', [
            'pageType' => 'INSTITUTION',
            'pageId' => $institution->id,
        ])->assertNotFound();
    }

    public function test_subscriptions_are_listed_per_user(): void
    {
        $institution = Institution::factory()->create();
        $club = Club::factory()->create();

        $alice = User::factory()->create();
        $bob = User::factory()->create();

        Subscription::query()->create([
            'id' => 'csub'.str_repeat('c', 20),
            'userId' => $alice->id, 'pageType' => 'INSTITUTION', 'institutionId' => $institution->id,
        ]);
        Subscription::query()->create([
            'id' => 'csub'.str_repeat('d', 20),
            'userId' => $alice->id, 'pageType' => 'CLUB', 'clubId' => $club->id,
        ]);

        Sanctum::actingAs($bob);

        $this->getJson('/api/v1/subscriptions')
            ->assertOk()
            ->assertJsonCount(0, 'subscriptions');

        Sanctum::actingAs($alice);

        $this->getJson('/api/v1/subscriptions')
            ->assertOk()
            ->assertJsonCount(2, 'subscriptions');
    }
}
