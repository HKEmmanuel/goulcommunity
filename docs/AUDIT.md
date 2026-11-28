# Audit technique — GOULCOMMUNITY (état initial)

> Réalisé avant toute modification, sur le dossier `D:\startup` tel que reçu.
> Chaque constat ci-dessous a été **vérifié dans le code ou dans la base**, pas déduit d'une intention annoncée.

---

## 1. Ce que le projet était réellement

| Élément | Réalité constatée |
|---|---|
| Framework | Next.js 16.4.5 (App Router, Turbopack), React 19, TypeScript 5 |
| Style | Tailwind CSS v4, composants maison (`src/components/ui`) |
| Base de données | **SQLite** (`prisma/dev.db`, 200 Ko, 16 tables) via **Prisma 6** |
| Authentification | **NextAuth v5 beta** (Credentials + bcryptjs), session JWT |
| API | 19 route handlers Next.js sous `src/app/api/**` |
| Backend séparé | **Aucun** — la logique métier vivait dans les route handlers |
| Tests | **Aucun** (ni Jest, ni Vitest, ni Playwright) |
| CI / déploiement | Aucun |

Le dossier `DOCUMENTATION_GOULCOMMUNITY_V1.md` annonçait une « version 1.0.0 Production Ready » avec PostgreSQL. **C'était faux** : la base est SQLite, la configuration `datasource` ne prévoit aucun PostgreSQL, et plusieurs fonctionnalités décrites n'existent pas (voir § 4).

---

## 2. Ce qui fonctionnait réellement

- Annuaire des établissements et des clubs, avec recherche et filtres **côté client** (`InstitutionDirectory`, `ClubDirectory`).
- Fiches détaillées établissement / club, alimentées par Prisma en composant serveur.
- Inscription, connexion, profil, changement de mot de passe.
- Abonnements indépendants (établissement **ou** club) avec compteur `subscriberCount`.
- Fil d'actualité filtré par abonnements + état de lecture individuel (`ReadReceipt`).
- Notifications internes avec compteur non-lu.
- Création / édition / suppression de publications par les gestionnaires.
- RBAC par page (`UserPageRole`) avec permissions (`PUBLISH_POST`, `MANAGE_ACCESS`, …).
- Back-office : certification des établissements, gestion des utilisateurs, journal d'audit.

Les 9 comptes de démonstration et leurs mots de passe documentés ont été **testés et validés** contre la nouvelle API (voir `docs/TESTING.md`).

---

## 3. Failles de sécurité et d'intégrité constatées

### 3.1 Autorisations

| # | Constat | Gravité |
|---|---|---|
| S1 | `GET /api/pages/{type}/{id}/roles` ne vérifiait **que la session**, pas `MANAGE_ACCESS` : tout utilisateur connecté pouvait lire les noms et e-mails de l'équipe d'une page. | Élevée |
| S2 | `GET /api/clubs/{id}` était **public** et renvoyait les demandes d'affiliation entrantes avec l'identité des demandeurs. | Moyenne |
| S3 | La page client `/dashboard/mes-clubs/[clubId]/parametres` n'avait **aucun contrôle serveur** ; seule l'UI masquait l'accès. | Élevée |
| S4 | `PATCH /api/users/me` acceptait `firstName`, `lastName`, `username` sans vérifier l'unicité du pseudo ni la validité du pays. | Moyenne |
| S5 | Aucune limitation de tentatives sur `/api/auth/login` (brute force illimité). | Élevée |

### 3.2 Intégrité des données

| # | Constat | Gravité |
|---|---|---|
| D1 | `@@unique([userId, pageType, clubId])` **n'empêchait pas** les doublons : en SQL, `NULL != NULL`, donc l'index ne s'appliquait jamais aux abonnements club (ni aux abonnements établissement). Le contrôle reposait uniquement sur un `findFirst` applicatif — course possible. | Élevée |
| D2 | Aucune contrainte n'imposait qu'une `Publication` pointe sur **exactement une** page : une publication `pageType=CLUB` avec `institutionId` renseigné était acceptée. | Élevée |
| D3 | Aucune contrainte n'imposait que `Subscription.institutionId` (ou `clubId`) corresponde à `pageType`. | Élevée |
| D4 | `subscriberCount` était un compteur dénormalisé incrémenté/décrémenté sans transaction ; il pouvait diverger et devenir négatif. | Moyenne |
| D5 | `posts.image` servait à stocker **du JSON de pièces jointes** en plus d'une URL d'image : double format, `JSON.parse` sans `try/catch` côté affichage. | Moyenne |
| D6 | Aucune zone de données JSON (`meta`, `educations`, `skills`) n'était validée. | Faible |

### 3.3 Mots de passe

- `HASH_VERIFY` de Laravel rejette les empreintes `$2a$` produites par bcryptjs → **tout utilisateur existant aurait été bloqué** lors de la bascule. Traité (voir `docs/MIGRATION.md`).

---

## 4. Fonctionnalités incomplètes ou cassées (vérifiées)

| # | Problème | Fichier d'origine |
|---|---|---|
| F1 | Le bouton « Vérifier » de création de club appelait `/api/institutions/{slug}`, **route inexistante** → 404 systématique. | `(dashboard)/dashboard/mes-clubs/creer/page.tsx:54` |
| F2 | Lien `/institutions/{slug}` → **404** (la route réelle est `/etablissements/`). | `mes-clubs/[clubId]/parametres/page.tsx:720` |
| F3 | Lien « Mot de passe oublié » vers `/auth/mot-de-passe-oublie`, **page inexistante**. | `auth/connexion/page.tsx:114` |
| F4 | Ancre `/#feuille-de-route` : **aucun élément avec cet id** sur la page d'accueil. | `Navbar.tsx:34`, `Footer.tsx:55` |
| F5 | `requireAuth()` levait une exception non interceptée : visiteur non connecté sur `/dashboard` → **erreur 500** au lieu d'une redirection. | `lib/session.ts` |
| F6 | `PostForm` monté sans `onSuccess` : après création, la liste ne se rafraîchissait pas. | `gestion/.../publications/page.tsx` |
| F7 | Filtre `?institution=` ignoré par l'annuaire des clubs. | `ClubDirectory.tsx` |
| F8 | `InstitutionFilters.tsx` : composant **mort**, jamais importé. | `components/institutions/` |
| F9 | Les annuaires filtrent **entièrement côté client** : toutes les lignes sont sérialisées dans le HTML. | `InstitutionDirectory.tsx`, `ClubDirectory.tsx` |
| F10 | Sidebars `w-64` masquées sous 768 px **sans menu alternatif** → navigation impossible sur mobile. | layouts dashboard/manager/admin |

---

## 5. Dettes techniques

1. **Aucune séparation des responsabilités** : les route handlers Next.js mélangeaient validation, autorisation, accès données et sérialisation.
2. **Duplication des règles** : `hasPermission` réimplémenté dans `lib/session.ts` et utilisé de façon incohérente (parfois absent, cf. S1).
3. **Aucune validation de schéma centralisée** : Zod côté route, rien côté base.
4. **`any` omniprésents** (page admin de 2 159 lignes, 100 Ko).
5. **Aucun test** sur les règles métier les plus sensibles (abonnements, notifications, permissions).
6. **Secrets** : `AUTH_SECRET` en clair et identique dans `.env` / `.env.local`.
7. **Assets** : fichiers médias stockés dans `public/uploads` avec des noms non normalisés, sans validation de type à l'upload.

---

## 6. Décision d'architecture retenue

Le prototype n'est pas jeté : le frontend, les composants et l'UX sont conservés. Ce qui change, c'est **où vivent les règles métier**.

- **Backend Laravel 12** = source unique de vérité : données, permissions, abonnements, notifications.
- **PostgreSQL** remplace SQLite, avec les contraintes que SQLite ne pouvait pas exprimer.
- **Sanctum** remplace NextAuth comme mécanisme d'authentification ; NextAuth ne conserve qu'un rôle de session chiffrée côté serveur Next.js (BFF).
- **Le frontend ne touche plus la base** : il appelle l'API via un client centralisé.

Détails : `docs/ARCHITECTURE.md`. Migration des données : `docs/MIGRATION.md`.
