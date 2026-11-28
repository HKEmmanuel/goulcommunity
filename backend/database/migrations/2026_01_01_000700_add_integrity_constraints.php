<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Integrity rules that the legacy schema could not express.
 *
 * SQLite (and PostgreSQL) treat NULLs as distinct in UNIQUE indexes, so Prisma's
 * `@@unique([userId, pageType, clubId])` never actually prevented a user from
 * subscribing twice to the same club. Partial unique indexes fix that, and CHECK
 * constraints guarantee that a row describes exactly one page at a time.
 */
return new class extends Migration
{
    public function up(): void
    {
        // Self-referencing hierarchy (club → parent club). Added after the table
        // exists so PostgreSQL can resolve the primary key.
        DB::statement('
            ALTER TABLE clubs ADD CONSTRAINT clubs_parent_club_foreign
            FOREIGN KEY ("parentClubId") REFERENCES clubs (id) ON DELETE SET NULL
        ');

        // ── Subscriptions: one row per (user, page) ──────────────────────────
        DB::statement("
            CREATE UNIQUE INDEX subscriptions_user_institution_unique
            ON subscriptions (\"userId\", \"institutionId\")
            WHERE \"institutionId\" IS NOT NULL
        ");

        DB::statement("
            CREATE UNIQUE INDEX subscriptions_user_club_unique
            ON subscriptions (\"userId\", \"clubId\")
            WHERE \"clubId\" IS NOT NULL
        ");

        DB::statement('
            ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_target_check CHECK (
                ("pageType" = \'INSTITUTION\' AND "institutionId" IS NOT NULL AND "clubId" IS NULL)
                OR
                ("pageType" = \'CLUB\' AND "clubId" IS NOT NULL AND "institutionId" IS NULL)
            )
        ');

        // ── Posts: exactly one owning page, consistent with pageType ─────────
        DB::statement('
            ALTER TABLE posts ADD CONSTRAINT posts_target_check CHECK (
                ("pageType" = \'INSTITUTION\' AND "institutionId" IS NOT NULL AND "clubId" IS NULL)
                OR
                ("pageType" = \'CLUB\' AND "clubId" IS NOT NULL AND "institutionId" IS NULL)
            )
        ');

        // A published post must carry a publication date.
        DB::statement("
            ALTER TABLE posts ADD CONSTRAINT posts_published_check CHECK (
                (\"status\" <> 'PUBLISHED') OR \"publishedAt\" IS NOT NULL
            )
        ");

        // ── Page roles: exactly one scope ────────────────────────────────────
        DB::statement('
            ALTER TABLE user_page_roles ADD CONSTRAINT user_page_roles_target_check CHECK (
                ("pageType" = \'INSTITUTION\' AND "institutionId" IS NOT NULL AND "clubId" IS NULL)
                OR
                ("pageType" = \'CLUB\' AND "clubId" IS NOT NULL AND "institutionId" IS NULL)
            )
        ');

        // A user holds a given role at most once per page.
        DB::statement("
            CREATE UNIQUE INDEX user_page_roles_unique_institution
            ON user_page_roles (\"userId\", \"roleId\", \"institutionId\")
            WHERE \"institutionId\" IS NOT NULL
        ");

        DB::statement("
            CREATE UNIQUE INDEX user_page_roles_unique_club
            ON user_page_roles (\"userId\", \"roleId\", \"clubId\")
            WHERE \"clubId\" IS NOT NULL
        ");

        // ── Affiliation requests: exactly one target ─────────────────────────
        DB::statement('
            ALTER TABLE club_affiliation_requests ADD CONSTRAINT affiliation_target_check CHECK (
                ("targetType" = \'CLUB\' AND "targetClubId" IS NOT NULL AND "targetInstitutionId" IS NULL)
                OR
                ("targetType" = \'INSTITUTION\' AND "targetInstitutionId" IS NOT NULL AND "targetClubId" IS NULL)
            )
        ');

        // Only one pending request between the same pair of pages.
        DB::statement("
            CREATE UNIQUE INDEX affiliation_pending_unique
            ON club_affiliation_requests (\"sourceClubId\", \"targetClubId\")
            WHERE \"status\" = 'PENDING' AND \"targetClubId\" IS NOT NULL
        ");

        // ── Enum domains: reject invalid values at the storage layer ─────────
        DB::statement("ALTER TABLE users ADD CONSTRAINT users_system_role_check CHECK (\"systemRole\" IN ('USER','STUDENT','CLUB_LEADER','INSTITUTION_ADMIN','MODERATOR','SUPER_ADMIN'))");
        DB::statement("ALTER TABLE institutions ADD CONSTRAINT institutions_verification_check CHECK (\"verificationStatus\" IN ('UNVERIFIED','CLAIMED','VERIFIED','SUSPENDED','REJECTED'))");
        DB::statement("ALTER TABLE clubs ADD CONSTRAINT clubs_verification_check CHECK (\"verificationStatus\" IN ('UNVERIFIED','CLAIMED','VERIFIED','SUSPENDED','REJECTED'))");
        DB::statement("ALTER TABLE posts ADD CONSTRAINT posts_type_check CHECK (\"type\" IN ('NEWS','ANNOUNCEMENT','EVENT','PRACTICAL','OFFICIAL'))");
        DB::statement("ALTER TABLE posts ADD CONSTRAINT posts_status_check CHECK (\"status\" IN ('DRAFT','PUBLISHED','WITHDRAWN'))");
        DB::statement("ALTER TABLE notifications ADD CONSTRAINT notifications_type_check CHECK (\"type\" IN ('NEW_POST','ANNOUNCEMENT','EVENT','SYSTEM'))");

        // Subscriber counters can never go negative.
        DB::statement('ALTER TABLE institutions ADD CONSTRAINT institutions_subscriber_count_check CHECK ("subscriberCount" >= 0)');
        DB::statement('ALTER TABLE clubs ADD CONSTRAINT clubs_subscriber_count_check CHECK ("subscriberCount" >= 0)');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE clubs DROP CONSTRAINT IF EXISTS clubs_subscriber_count_check');
        DB::statement('ALTER TABLE institutions DROP CONSTRAINT IF EXISTS institutions_subscriber_count_check');
        DB::statement('ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check');
        DB::statement('ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_status_check');
        DB::statement('ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_type_check');
        DB::statement('ALTER TABLE clubs DROP CONSTRAINT IF EXISTS clubs_verification_check');
        DB::statement('ALTER TABLE institutions DROP CONSTRAINT IF EXISTS institutions_verification_check');
        DB::statement('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_system_role_check');
        DB::statement('DROP INDEX IF EXISTS affiliation_pending_unique');
        DB::statement('ALTER TABLE club_affiliation_requests DROP CONSTRAINT IF EXISTS affiliation_target_check');
        DB::statement('DROP INDEX IF EXISTS user_page_roles_unique_club');
        DB::statement('DROP INDEX IF EXISTS user_page_roles_unique_institution');
        DB::statement('ALTER TABLE user_page_roles DROP CONSTRAINT IF EXISTS user_page_roles_target_check');
        DB::statement('ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_published_check');
        DB::statement('ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_target_check');
        DB::statement('ALTER TABLE subscriptions DROP CONSTRAINT IF EXISTS subscriptions_target_check');
        DB::statement('DROP INDEX IF EXISTS subscriptions_user_club_unique');
        DB::statement('DROP INDEX IF EXISTS subscriptions_user_institution_unique');
        DB::statement('ALTER TABLE clubs DROP CONSTRAINT IF EXISTS clubs_parent_club_foreign');
    }
};
