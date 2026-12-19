<?php

use App\Http\Controllers\Api\V1\AdminController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BlogArticleController;
use App\Http\Controllers\Api\V1\ClubAffiliationController;
use App\Http\Controllers\Api\V1\ClubController;
use App\Http\Controllers\Api\V1\DeviceController;
use App\Http\Controllers\Api\V1\ClaimController;
use App\Http\Controllers\Api\V1\DirectoryController;
use App\Http\Controllers\Api\V1\FeedController;
use App\Http\Controllers\Api\V1\InstitutionController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\PageRoleController;
use App\Http\Controllers\Api\V1\PostController;
use App\Http\Controllers\Api\V1\SubscriptionController;
use App\Http\Controllers\Api\V1\UploadController;
use App\Http\Controllers\Api\V1\UserPageController;
use App\Http\Middleware\EnsureSuperAdmin;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| GOULCOMMUNITY API — v1
|--------------------------------------------------------------------------
| Single API consumed by the Next.js web client today and by the Flutter
| application tomorrow. Bearer tokens (Sanctum) only: no cookies, no CSRF.
| Every authorisation decision is taken here, never in the client.
*/

Route::prefix('v1')->group(function () {

    // ── Public directory ───────────────────────────────────────────────────
    Route::get('health', fn () => response()->json(['status' => 'ok']));

    Route::get('categories', [DirectoryController::class, 'categories']);
    Route::get('search', [DirectoryController::class, 'search']);

    Route::get('institutions', [InstitutionController::class, 'index']);
    Route::get('institutions/facets', [InstitutionController::class, 'facets']);
    Route::get('institutions/cities', [InstitutionController::class, 'cities']);
    Route::get('institutions/search', [InstitutionController::class, 'search']);
    Route::get('institutions/{slug}', [InstitutionController::class, 'show']);

    Route::get('clubs', [ClubController::class, 'index']);
    Route::get('clubs/{slug}', [ClubController::class, 'show']);

    Route::get('blog-articles', [BlogArticleController::class, 'index']);
Route::get('blog-articles/categories', [BlogArticleController::class, 'categories']);
Route::get('blog-articles/{slug}', [BlogArticleController::class, 'show']);

Route::get('posts', [PostController::class, 'index']);
    Route::get('posts/{id}', [PostController::class, 'show']);

    // ── Authentication ─────────────────────────────────────────────────────
    Route::middleware('throttle:auth')->group(function () {
        Route::post('auth/register', [AuthController::class, 'register']);
Route::get('auth/username-suggestion', [AuthController::class, 'usernameSuggestion']);
Route::post('auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:6,1');
Route::post('auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1');
        Route::post('auth/login', [AuthController::class, 'login']);
Route::post('auth/google', [AuthController::class, 'google'])->middleware('throttle:20,1');
    });

    // ── Authenticated ──────────────────────────────────────────────────────
    Route::middleware('auth:sanctum')->group(function () {

        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::patch('auth/me', [AuthController::class, 'updateProfile']);
        Route::delete('auth/me', [AuthController::class, 'destroyAccount']);
        // Compatibility alias kept for the existing web client.
        Route::get('users/me', [AuthController::class, 'me']);
        Route::patch('users/me', [AuthController::class, 'updateProfile']);

        Route::get('me/pages', [UserPageController::class, 'index']);

        // Subscriptions: strictly independent per page.
        Route::get('subscriptions', [SubscriptionController::class, 'index']);
        Route::post('subscriptions', [SubscriptionController::class, 'store']);
        Route::delete('subscriptions', [SubscriptionController::class, 'destroy']);

        // Personalised feed.
        Route::get('feed', [FeedController::class, 'index']);

        // Notifications + per-user read state.
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::get('notifications/count', [NotificationController::class, 'count']);
        Route::post('notifications/read', [NotificationController::class, 'markRead']);

        // Publications.
        Route::post('posts', [PostController::class, 'store']);
        Route::patch('posts/{id}', [PostController::class, 'update']);
        Route::delete('posts/{id}', [PostController::class, 'destroy']);

        // Clubs management.
        Route::post('clubs', [ClubController::class, 'store']);
        Route::get('clubs/{id}/management', [ClubController::class, 'management']);
        Route::patch('clubs/{id}', [ClubController::class, 'update']);
        Route::delete('clubs/{id}', [ClubController::class, 'destroy']);

        // Institutions management.
        Route::patch('institutions/{id}', [InstitutionController::class, 'update']);

        // Affiliations.
        Route::get('clubs/{id}/affiliations', [ClubAffiliationController::class, 'index']);
        Route::get('institutions/{id}/affiliations', [ClubAffiliationController::class, 'institutionIndex']);
        Route::post('clubs/{id}/affiliations', [ClubAffiliationController::class, 'store']);
        Route::patch('clubs/{id}/affiliations/{affiliationId}', [ClubAffiliationController::class, 'update']);
        Route::delete('clubs/{id}/affiliations/{affiliationId}', [ClubAffiliationController::class, 'destroy']);

        // Delegation of page access.
        Route::get('pages/{pageType}/{pageId}/roles', [PageRoleController::class, 'index']);
        Route::post('pages/{pageType}/{pageId}/roles', [PageRoleController::class, 'store']);
        Route::delete('pages/{pageType}/{pageId}/roles', [PageRoleController::class, 'destroy']);

        // Revendication de page : declarer representer un club ou un etablissement.
        Route::post('claims', [ClaimController::class, 'store'])->middleware('throttle:10,1');
        Route::get('claims/mine', [ClaimController::class, 'mine']);

        // Appareils pour les notifications push (FCM).
        Route::post('devices', [DeviceController::class, 'store']);
        Route::delete('devices/{token}', [DeviceController::class, 'destroy']);

        Route::post('uploads/token', [UploadController::class, 'token']);
        Route::post('uploads', [UploadController::class, 'store']);

        // ── Platform administration ────────────────────────────────────────
        Route::middleware(EnsureSuperAdmin::class)->prefix('admin')->group(function () {
            Route::get('stats', [AdminController::class, 'stats']);

            Route::get('users', [AdminController::class, 'users']);
            Route::post('users', [AdminController::class, 'storeUser']);
            Route::patch('users/{id}', [AdminController::class, 'updateUser']);
            Route::post('users/{id}/roles', [AdminController::class, 'assignSystemRole']);
            Route::delete('users/{id}/roles', [AdminController::class, 'revokeSystemRole']);

            // File de validation des revendications de page.
            Route::get('claims', [ClaimController::class, 'index']);
            Route::patch('claims/{id}', [ClaimController::class, 'review']);

            Route::get('institutions', [AdminController::class, 'institutions']);
            Route::post('institutions', [InstitutionController::class, 'store']);
            Route::post('institutions/import', [AdminController::class, 'importInstitutions']);
            Route::patch('institutions/{id}', [AdminController::class, 'updateInstitution']);
            Route::delete('institutions/{id}', [AdminController::class, 'destroyInstitution']);

            // Rédaction du blog
            Route::get('blog-articles', [BlogArticleController::class, 'adminIndex']);
            Route::get('blog-articles/{id}', [BlogArticleController::class, 'adminShow']);
            Route::post('blog-articles', [BlogArticleController::class, 'store']);
            Route::patch('blog-articles/{id}', [BlogArticleController::class, 'update']);
            Route::delete('blog-articles/{id}', [BlogArticleController::class, 'destroy']);
        });
    });
});
