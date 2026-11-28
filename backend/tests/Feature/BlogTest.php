<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\PageType;
use App\Enums\RoleKey;
use App\Models\Club;
use App\Models\Institution;
use App\Models\Post;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

/**
 * Blog public : liste transversale des articles publiés, recherche, filtre par
 * type, et accès à la fiche article.
 */
class BlogTest extends ApiTestCase
{
    private function publish(User $user, PageType $type, string $pageId, array $attributes = []): Post
    {
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/v1/posts', array_merge([
            'title' => 'Titre',
            'content' => 'Contenu de l article.',
            'pageType' => $type->value,
            'pageId' => $pageId,
        ], $attributes))->assertCreated();

        return Post::query()->findOrFail($response->json('post.id'));
    }

    public function test_the_blog_lists_published_articles_from_every_page(): void
    {
        $institution = Institution::factory()->create(['name' => 'Universite de Lome']);
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_OWNER);

        $club = Club::factory()->create(['name' => 'Club Robotique']);
        $clubPresident = User::factory()->create();
        $this->assignPageRole($clubPresident, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        $this->publish($president, PageType::INSTITUTION, $institution->id, [
            'title' => 'Rentree universitaire',
        ]);

        $this->publish($clubPresident, PageType::CLUB, $club->id, [
            'title' => 'Concours de robotique',
        ]);

        auth()->forgetGuards();

        $response = $this->getJson('/api/v1/posts')->assertOk();

        $this->assertSame(2, $response->json('total'));
        $titles = collect($response->json('posts'))->pluck('title');
        $this->assertTrue($titles->contains('Rentree universitaire'));
        $this->assertTrue($titles->contains('Concours de robotique'));
    }

    public function test_the_blog_can_be_filtered_by_type(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        $this->publish($president, PageType::CLUB, $club->id, ['title' => 'Une news', 'type' => 'NEWS']);
        $this->publish($president, PageType::CLUB, $club->id, ['title' => 'Un evenement', 'type' => 'EVENT']);

        auth()->forgetGuards();

        $this->getJson('/api/v1/posts?type=EVENT')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('posts.0.title', 'Un evenement');
    }

    public function test_the_blog_can_be_searched(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        $this->publish($president, PageType::CLUB, $club->id, [
            'title' => 'Atelier de robotique',
            'content' => 'Inscriptions ouvertes.',
        ]);
        $this->publish($president, PageType::CLUB, $club->id, [
            'title' => 'Tournoi de football',
            'content' => 'Samedi au campus.',
        ]);

        auth()->forgetGuards();

        $this->getJson('/api/v1/posts?q=robotique')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('posts.0.title', 'Atelier de robotique');

        // La recherche porte aussi sur le contenu.
        $this->getJson('/api/v1/posts?q=campus')
            ->assertOk()
            ->assertJsonPath('total', 1);
    }

    public function test_a_published_article_is_readable_with_its_source(): void
    {
        $institution = Institution::factory()->create(['name' => 'ESGIS Togo']);
        $owner = User::factory()->create();
        $this->assignPageRole($owner, PageType::INSTITUTION, $institution->id, RoleKey::INSTITUTION_OWNER);

        $post = $this->publish($owner, PageType::INSTITUTION, $institution->id, [
            'title' => 'Ouverture des inscriptions',
        ]);

        auth()->forgetGuards();

        $this->getJson("/api/v1/posts/{$post->id}")
            ->assertOk()
            ->assertJsonPath('post.title', 'Ouverture des inscriptions')
            ->assertJsonPath('post.institution.name', 'ESGIS Togo');
    }

    public function test_a_draft_is_neither_listed_nor_readable(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        $draft = $this->publish($president, PageType::CLUB, $club->id, [
            'title' => 'Brouillon secret',
            'status' => 'DRAFT',
        ]);

        auth()->forgetGuards();

        $this->getJson('/api/v1/posts')->assertOk()->assertJsonPath('total', 0);
        $this->getJson("/api/v1/posts/{$draft->id}")->assertNotFound();
    }

    public function test_the_blog_is_paginated(): void
    {
        $club = Club::factory()->create();
        $president = User::factory()->create();
        $this->assignPageRole($president, PageType::CLUB, $club->id, RoleKey::CLUB_PRESIDENT);

        foreach (range(1, 3) as $index) {
            $this->publish($president, PageType::CLUB, $club->id, ['title' => "Article {$index}"]);
        }

        auth()->forgetGuards();

        $first = $this->getJson('/api/v1/posts?per_page=2')->assertOk();
        $this->assertSame(3, $first->json('total'));
        $this->assertCount(2, $first->json('posts'));

        $second = $this->getJson('/api/v1/posts?per_page=2&page=2')->assertOk();
        $this->assertCount(1, $second->json('posts'));
    }
}
