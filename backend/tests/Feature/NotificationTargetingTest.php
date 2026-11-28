<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\PageType;
use App\Enums\RoleKey;
use App\Models\Club;
use App\Models\Institution;
use App\Models\Notification;
use App\Models\ReadReceipt;
use App\Models\Subscription;
use App\Models\User;
use App\Support\Ids;
use Laravel\Sanctum\Sanctum;

/**
 * BUSINESS RULE: a publication notifies the subscribers of its own page only.
 */
class NotificationTargetingTest extends ApiTestCase
{
    private function subscribe(User $user, PageType $type, string $pageId): Subscription
    {
        return Subscription::query()->create([
            'id' => Ids::make(),
            'userId' => $user->id,
            'pageType' => $type->value,
            $type === PageType::INSTITUTION ? 'institutionId' : 'clubId' => $pageId,
        ]);
    }

    public function test_institution_post_notifies_only_institution_subscribers(): void
    {
        $institution = Institution::factory()->create();
        $club = Club::factory()->forInstitution($institution->id)->create();

        $instFollower = User::factory()->create();
        $clubFollower = User::factory()->create();
        $manager = User::factory()->create();

        $this->subscribe($instFollower, PageType::INSTITUTION, $institution->id);
        $this->subscribe($clubFollower, PageType::CLUB, $club->id);
        $this->assignPageRole($manager, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_OWNER);

        Sanctum::actingAs($manager);

        $this->postJson('/api/v1/posts', [
            'title' => 'Rentrée universitaire',
            'content' => 'Les inscriptions sont ouvertes.',
            'pageType' => 'INSTITUTION',
            'pageId' => $institution->id,
        ])->assertCreated();

        $this->assertSame(1, Notification::query()->count());
        $this->assertTrue(Notification::query()->where('userId', $instFollower->id)->exists());
        $this->assertFalse(Notification::query()->where('userId', $clubFollower->id)->exists());
    }

    public function test_club_post_notifies_only_club_subscribers_even_when_they_follow_the_institution(): void
    {
        $institution = Institution::factory()->create();
        $club = Club::factory()->forInstitution($institution->id)->create();

        $both = User::factory()->create();
        $instOnly = User::factory()->create();

        $this->subscribe($both, PageType::INSTITUTION, $institution->id);
        $this->subscribe($both, PageType::CLUB, $club->id);
        $this->subscribe($instOnly, PageType::INSTITUTION, $institution->id);

        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);

        $this->postJson('/api/v1/posts', [
            'title' => 'Réunion du club',
            'content' => 'Mercredi à 17h.',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->assertCreated();

        $this->assertSame(1, Notification::query()->count());
        $this->assertTrue(Notification::query()->where('userId', $both->id)->exists());
        $this->assertFalse(Notification::query()->where('userId', $instOnly->id)->exists());
    }

    public function test_the_author_is_not_notified_of_their_own_publication(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();

        $this->subscribe($president, PageType::CLUB, $club->id);
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);

        $this->postJson('/api/v1/posts', [
            'title' => 'Annonce',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->assertCreated();

        $this->assertSame(0, Notification::query()->count());
    }

    public function test_disabling_notifications_creates_none(): void
    {
        $club = Club::factory()->create();
        $follower = User::factory()->create();
        $president = User::factory()->create();

        $this->subscribe($follower, PageType::CLUB, $club->id);
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);

        $this->postJson('/api/v1/posts', [
            'title' => 'Silencieux',
            'content' => 'Pas de notification',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
            'notifySubscribers' => false,
        ])->assertCreated();

        $this->assertSame(0, Notification::query()->count());
    }

    public function test_draft_does_not_notify(): void
    {
        $club = Club::factory()->create();
        $follower = User::factory()->create();
        $president = User::factory()->create();

        $this->subscribe($follower, PageType::CLUB, $club->id);
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);

        $this->postJson('/api/v1/posts', [
            'title' => 'Brouillon',
            'content' => 'Pas encore publié',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
            'status' => 'DRAFT',
        ])->assertCreated();

        $this->assertSame(0, Notification::query()->count());
    }

    public function test_read_state_is_strictly_per_user(): void
    {
        $institution = Institution::factory()->create();
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $manager = User::factory()->create();

        $this->subscribe($alice, PageType::INSTITUTION, $institution->id);
        $this->subscribe($bob, PageType::INSTITUTION, $institution->id);
        $this->assignPageRole($manager, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_OWNER);

        Sanctum::actingAs($manager);
        $postId = $this->postJson('/api/v1/posts', [
            'title' => 'Annonce officielle',
            'content' => 'Contenu',
            'pageType' => 'INSTITUTION',
            'pageId' => $institution->id,
        ])->json('post.id');

        // Alice reads it.
        Sanctum::actingAs($alice);
        $this->postJson('/api/v1/notifications/read', ['postId' => $postId])->assertOk();
        $this->getJson('/api/v1/notifications/count')->assertJsonPath('count', 0);

        // Bob's state is untouched.
        Sanctum::actingAs($bob);
        $this->getJson('/api/v1/notifications/count')->assertJsonPath('count', 1);

        $this->assertSame(1, ReadReceipt::query()->count());
    }

    public function test_mark_all_as_read_creates_one_receipt_per_notification(): void
    {
        $institution = Institution::factory()->create();
        $alice = User::factory()->create();
        $manager = User::factory()->create();

        $this->subscribe($alice, PageType::INSTITUTION, $institution->id);
        $this->assignPageRole($manager, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_OWNER);

        Sanctum::actingAs($manager);
        foreach (['Un', 'Deux'] as $title) {
            $this->postJson('/api/v1/posts', [
                'title' => $title,
                'content' => 'Contenu',
                'pageType' => 'INSTITUTION',
                'pageId' => $institution->id,
            ])->assertCreated();
        }

        Sanctum::actingAs($alice);
        $this->getJson('/api/v1/notifications/count')->assertJsonPath('count', 2);

        $this->postJson('/api/v1/notifications/read', ['markAll' => true])
            ->assertOk()
            ->assertJsonPath('count', 2);

        $this->getJson('/api/v1/notifications/count')->assertJsonPath('count', 0);
    }

    public function test_notifications_are_listed_with_their_publication(): void
    {
        $institution = Institution::factory()->create();
        $alice = User::factory()->create();
        $manager = User::factory()->create();

        $this->subscribe($alice, PageType::INSTITUTION, $institution->id);
        $this->assignPageRole($manager, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_OWNER);

        Sanctum::actingAs($manager);
        $this->postJson('/api/v1/posts', [
            'title' => 'Titre notifié',
            'content' => 'Contenu',
            'pageType' => 'INSTITUTION',
            'pageId' => $institution->id,
        ])->assertCreated();

        Sanctum::actingAs($alice);
        $this->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonCount(1, 'notifications')
            ->assertJsonPath('notifications.0.post.title', 'Titre notifié')
            ->assertJsonPath('notifications.0.isRead', false);
    }
}
