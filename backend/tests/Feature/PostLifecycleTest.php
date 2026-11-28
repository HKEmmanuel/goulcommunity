<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\PageType;
use App\Enums\PostStatus;
use App\Enums\RoleKey;
use App\Models\Club;
use App\Models\Notification;
use App\Models\Post;
use App\Models\Subscription;
use App\Models\User;
use App\Support\Ids;
use Laravel\Sanctum\Sanctum;

class PostLifecycleTest extends ApiTestCase
{
    private function subscribe(User $user, PageType $type, string $pageId): void
    {
        Subscription::query()->create([
            'id' => Ids::make(),
            'userId' => $user->id,
            'pageType' => $type->value,
            $type === PageType::INSTITUTION ? 'institutionId' : 'clubId' => $pageId,
        ]);
    }

    public function test_a_draft_is_not_publicly_visible(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);
        $this->postJson('/api/v1/posts', [
            'title' => 'Brouillon',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
            'status' => 'DRAFT',
        ])->assertCreated();

        // Anonymous visitor never sees it.
        auth()->forgetGuards();

        $this->getJson("/api/v1/posts?pageType=CLUB&pageId={$club->id}")
            ->assertOk()
            ->assertJsonCount(0, 'posts');
    }

    public function test_a_published_post_is_publicly_visible(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);
        $this->postJson('/api/v1/posts', [
            'title' => 'Publié',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->assertCreated();

        auth()->forgetGuards();

        $this->getJson("/api/v1/posts?pageType=CLUB&pageId={$club->id}")
            ->assertOk()
            ->assertJsonCount(1, 'posts')
            ->assertJsonPath('posts.0.title', 'Publié');
    }

    public function test_publishing_a_draft_sets_the_date_and_notifies_once(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $follower = User::factory()->create();

        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);
        $this->subscribe($follower, PageType::CLUB, $club->id);

        Sanctum::actingAs($president);

        $postId = $this->postJson('/api/v1/posts', [
            'title' => 'Brouillon',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
            'status' => 'DRAFT',
        ])->assertCreated()->json('post.id');

        $this->assertNull(Post::query()->find($postId)->publishedAt);

        $this->patchJson("/api/v1/posts/{$postId}", ['status' => 'PUBLISHED'])->assertOk();

        $this->assertNotNull(Post::query()->find($postId)->publishedAt);
        $this->assertSame(1, Notification::query()->where('postId', $postId)->count());

        // Saving the published post again must not notify twice.
        $this->patchJson("/api/v1/posts/{$postId}", ['title' => 'Titre corrigé'])->assertOk();
        $this->assertSame(1, Notification::query()->where('postId', $postId)->count());
    }

    public function test_an_author_can_edit_their_own_post(): void
    {
        $club = Club::factory()->create();
        $secretary = User::factory()->create();
        $this->assignPageRole($secretary, PageType::CLUB, $club->id, RoleKey::CLUB_SECRETARY);

        Sanctum::actingAs($secretary);

        $postId = $this->postJson('/api/v1/posts', [
            'title' => 'Original',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->json('post.id');

        // The secretary can publish but has no moderation rights; as the author
        // they may still edit their own post.
        $this->patchJson("/api/v1/posts/{$postId}", ['title' => 'Corrigé'])
            ->assertOk()
            ->assertJsonPath('post.title', 'Corrigé');
    }

    public function test_a_stranger_cannot_edit_someone_elses_post(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);
        $postId = $this->postJson('/api/v1/posts', [
            'title' => 'Du président',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->json('post.id');

        $stranger = User::factory()->create();
        Sanctum::actingAs($stranger);

        $this->patchJson("/api/v1/posts/{$postId}", ['title' => 'Piraté'])->assertForbidden();
        $this->deleteJson("/api/v1/posts/{$postId}")->assertForbidden();
    }

    public function test_deleting_a_post_removes_its_notifications(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $follower = User::factory()->create();

        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);
        $this->subscribe($follower, PageType::CLUB, $club->id);

        Sanctum::actingAs($president);
        $postId = $this->postJson('/api/v1/posts', [
            'title' => 'À supprimer',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->json('post.id');

        $this->assertSame(1, Notification::query()->count());

        $this->deleteJson("/api/v1/posts/{$postId}")->assertOk();

        $this->assertSame(0, Notification::query()->count());
        $this->assertDatabaseMissing('posts', ['id' => $postId]);
    }

    public function test_media_are_normalised_in_the_payload(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);

        $response = $this->postJson('/api/v1/posts', [
            'title' => 'Avec pièces jointes',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
            'media' => [
                ['url' => 'https://cdn.test/photo.jpg'],
                ['url' => 'https://cdn.test/dossier.pdf', 'type' => 'file', 'name' => 'Dossier'],
            ],
        ])->assertCreated();

        $this->assertSame('https://cdn.test/photo.jpg', $response->json('post.image'));
        $this->assertCount(2, $response->json('post.media'));
        $this->assertSame('file', $response->json('post.media.1.type'));
    }

    public function test_legacy_json_image_column_is_exposed_as_media(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        $post = Post::query()->create([
            'id' => Ids::make(),
            'title' => 'Ancien format',
            'content' => 'Contenu',
            'image' => json_encode([['url' => 'https://cdn.test/old.png', 'type' => 'image']]),
            'authorId' => $president->id,
            'pageType' => PageType::CLUB,
            'clubId' => $club->id,
            'type' => 'NEWS',
            'status' => PostStatus::PUBLISHED,
            'publishedAt' => now(),
        ]);

        Sanctum::actingAs($president);

        $this->getJson("/api/v1/posts/{$post->id}")
            ->assertOk()
            ->assertJsonPath('post.image', 'https://cdn.test/old.png')
            ->assertJsonPath('post.media.0.url', 'https://cdn.test/old.png');
    }

    public function test_reading_a_post_creates_a_receipt(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $reader = User::factory()->create();

        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);
        $postId = $this->postJson('/api/v1/posts', [
            'title' => 'À lire',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
        ])->json('post.id');

        Sanctum::actingAs($reader);
        $this->getJson("/api/v1/posts/{$postId}")
            ->assertOk()
            ->assertJsonPath('post.isRead', true);

        $this->assertDatabaseHas('read_receipts', ['userId' => $reader->id, 'postId' => $postId]);
    }

    public function test_drafts_are_hidden_from_unrelated_users(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        Sanctum::actingAs($president);
        $postId = $this->postJson('/api/v1/posts', [
            'title' => 'Brouillon',
            'content' => 'Contenu',
            'pageType' => 'CLUB',
            'pageId' => $club->id,
            'status' => 'DRAFT',
        ])->json('post.id');

        $stranger = User::factory()->create();
        Sanctum::actingAs($stranger);

        $this->getJson("/api/v1/posts/{$postId}")->assertNotFound();

        // ... but the author can still open it.
        Sanctum::actingAs($president);
        $this->getJson("/api/v1/posts/{$postId}")->assertOk();
    }
}
