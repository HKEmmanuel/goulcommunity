<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\PostStatus;
use App\Models\BlogArticle;
use App\Models\User;
use App\Support\Ids;
use Laravel\Sanctum\Sanctum;

/**
 * Blog éditorial : rédaction réservée à l'administration, lecture publique des
 * seuls articles publiés.
 */
class BlogArticleTest extends ApiTestCase
{
    private function article(array $attributes = []): BlogArticle
    {
        return BlogArticle::query()->create(array_merge([
            'id' => Ids::make(),
            'slug' => 'article-'.Ids::make(),
            'title' => 'Article de test',
            'excerpt' => 'Resume',
            'content' => 'Contenu suffisamment long pour etre valide.',
            'status' => PostStatus::PUBLISHED->value,
            'authorId' => User::factory()->superAdmin()->create()->id,
            'publishedAt' => now()->subHour(),
        ], $attributes));
    }

    public function test_the_public_blog_lists_only_published_articles(): void
    {
        $this->article(['title' => 'Article publie']);
        $this->article(['title' => 'Brouillon', 'status' => PostStatus::DRAFT->value, 'publishedAt' => null]);

        $response = $this->getJson('/api/v1/blog-articles')->assertOk();

        $this->assertSame(1, $response->json('total'));
        $this->assertSame('Article publie', $response->json('articles.0.title'));
        // Le contenu complet n'est pas transmis dans la liste.
        $this->assertArrayNotHasKey('content', $response->json('articles.0'));
    }

    public function test_an_article_is_readable_by_slug_and_counts_the_view(): void
    {
        $article = $this->article(['title' => 'Universite de Lome', 'slug' => 'universite-de-lome']);

        $response = $this->getJson('/api/v1/blog-articles/universite-de-lome')->assertOk();

        $response->assertJsonPath('article.title', 'Universite de Lome');
        $this->assertArrayHasKey('content', $response->json('article'));

        $this->assertSame(1, $article->refresh()->viewCount);
    }

    public function test_a_draft_is_not_readable_by_its_slug(): void
    {
        $this->article(['slug' => 'brouillon', 'status' => PostStatus::DRAFT->value, 'publishedAt' => null]);

        $this->getJson('/api/v1/blog-articles/brouillon')->assertNotFound();
    }

    public function test_an_admin_can_write_a_published_article(): void
    {
        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $response = $this->postJson('/api/v1/admin/blog-articles', [
            'title' => 'Les bourses 2026',
            'content' => 'Toutes les informations sur les bourses disponibles cette annee.',
            'category' => 'Vie du reseau',
            'status' => 'PUBLISHED',
        ])->assertCreated();

        $response->assertJsonPath('article.status', 'PUBLISHED');
        $this->assertNotNull($response->json('article.publishedAt'));
        $this->assertSame('les-bourses-2026', $response->json('article.slug'));
        // Un extrait est derive du contenu quand il n'est pas fourni.
        $this->assertStringContainsString('Toutes les informations', $response->json('article.excerpt'));

        auth()->forgetGuards();

        $this->getJson('/api/v1/blog-articles')->assertOk()->assertJsonPath('total', 1);
    }

    public function test_an_admin_can_update_and_unpublish_an_article(): void
    {
        $article = $this->article();
        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $this->patchJson("/api/v1/admin/blog-articles/{$article->id}", [
            'title' => 'Titre corrige',
            'status' => 'DRAFT',
        ])->assertOk()->assertJsonPath('article.title', 'Titre corrige');

        $this->assertNull($article->refresh()->publishedAt);
        $this->assertSame(PostStatus::DRAFT, $article->status);

        auth()->forgetGuards();

        $this->getJson('/api/v1/blog-articles')->assertOk()->assertJsonPath('total', 0);
    }

    public function test_two_articles_cannot_share_a_slug(): void
    {
        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $this->postJson('/api/v1/admin/blog-articles', [
            'title' => 'Meme titre',
            'content' => 'Un contenu assez long pour passer la validation.',
        ])->assertCreated()->assertJsonPath('article.slug', 'meme-titre');

        $this->postJson('/api/v1/admin/blog-articles', [
            'title' => 'Meme titre',
            'content' => 'Un autre contenu assez long pour valider.',
        ])->assertCreated()->assertJsonPath('article.slug', 'meme-titre-2');
    }

    public function test_only_an_admin_can_write(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/v1/admin/blog-articles', [
            'title' => 'Tentative',
            'content' => 'Contenu de tentative assez long.',
        ])->assertForbidden();
    }

    public function test_the_title_is_required(): void
    {
        Sanctum::actingAs(User::factory()->superAdmin()->create());

        $this->postJson('/api/v1/admin/blog-articles', [
            'content' => 'Un contenu sans titre.',
        ])->assertStatus(422)->assertJsonValidationErrors('title');
    }
}
