# Migration — de SQLite/Prisma/NextAuth vers PostgreSQL/Laravel/Sanctum

## 1. Principe

Aucune donnée n'a été supprimée ni recréée. La migration **copie** les lignes
existantes en conservant leurs identifiants (`cuid`), ce qui préserve toutes les
relations : abonnements, rôles par page, notifications, états de lecture,
affiliations, journal d'audit.

L'ancienne base SQLite (`prisma/dev.db`) est **intacte** et sert de sauvegarde.
Elle n'est plus lue par l'application.

## 2. Export des données

```powershell
node scripts/export-legacy.mjs
# → backend/database/legacy/export.json
```

Le script utilise Prisma en lecture seule et exporte les 16 tables dans l'ordre
des dépendances.

## 3. Import dans PostgreSQL

```powershell
cd backend
php artisan migrate --force        # crée le schéma
php artisan db:seed --force        # rôles, permissions, catégories de référence
php artisan goul:import-legacy     # copie les données existantes
```

Options utiles :

```powershell
php artisan goul:import-legacy --dry-run        # valide sans écrire
php artisan goul:import-legacy --skip-invalid   # ignore les lignes incohérentes
```

La commande :

1. **valide** les invariants que le schéma SQLite ne pouvait pas exprimer
   (cible cohérente avec `pageType`, utilisateurs/auteurs existants, publication
   datée si `PUBLISHED`, catégories et établissements référencés) ;
2. refuse d'écrire si une incohérence est détectée, sauf `--skip-invalid` ;
3. insère avec `ON CONFLICT DO NOTHING` — l'import est **rejouable** sans doublon ;
4. resynchronise la matrice de permissions (`RolePermissionSeeder`).

### Remappages nécessaires

Deux tables de référence sont créées par l'application avec leurs propres
identifiants ; les références héritées sont donc remappées **par clé métier**, pas
par identifiant :

| Référence | Clé de correspondance |
|---|---|
| `user_page_roles.roleId` | `roles.key` (ex. `CLUB_PRESIDENT`) |
| `institutions.categoryId`, `clubs.categoryId` | `categories.slug` |

Toutes les autres tables conservent leurs identifiants à l'identique.

### Résultat constaté sur les données réelles

| Table | Lignes importées |
|---|---|
| users | 9 |
| categories | 6 |
| institutions | 6 |
| clubs | 6 |
| user_page_roles | 7 |
| club_affiliation_requests | 1 |
| subscriptions | 7 |
| posts | 8 |
| notifications | 9 |
| read_receipts | 5 |
| audit_logs | 18 |

Les 8 comptes documentés ont été testés : connexion réussie pour chacun.

## 4. Migration de l'authentification

### Problème découvert

Les mots de passe existants ont été hachés par **bcryptjs**, qui produit des
empreintes `$2a$`. Laravel, par défaut, refuse toute empreinte qui ne commence
pas par `$2y$` (`BcryptHasher::verifyAlgorithm`) : **sans correctif, aucun
utilisateur existant n'aurait pu se connecter**.

### Solution

1. `HASH_VERIFY=false` dans `backend/.env` (voir `config/hashing.php`) : la
   vérification utilise `password_verify()`, qui accepte `$2a$`, `$2b$` et `$2y$`.
2. **Re-hachage transparent à la connexion** (`AuthController::login`) : si
   `Hash::needsRehash()` est vrai, l'empreinte est réécrite en `$2y$` avec le coût
   courant. Après la première connexion, chaque compte est au format actuel.

Test dédié : `AuthenticationTest::test_legacy_bcrypt_hash_is_accepted_and_upgraded`.

### Répartition des rôles

| Avant | Après |
|---|---|
| NextAuth valide les identifiants contre Prisma | NextAuth appelle `POST /api/v1/auth/login` |
| Session JWT NextAuth = identité | Session JWT NextAuth = identité **+ jeton Sanctum chiffré** |
| Routes Next.js appliquent les règles | Laravel applique les règles, Next.js ne fait que transporter |

Le jeton Sanctum n'est **jamais** transmis au navigateur : il est lu côté serveur
par `src/lib/api/token.ts` depuis le cookie chiffré.

## 5. Migration des appels API

| Avant | Après |
|---|---|
| 19 route handlers métier (`src/app/api/**`) | `src/app/api/[...path]/route.ts` (proxy) + `auth/register` |
| 13 composants serveur interrogeant Prisma | `src/lib/api/endpoints.ts` |
| `lib/session.ts` réimplémentait `hasPermission` | supprimé ; les permissions viennent de l'API |

Le proxy conserve **les mêmes chemins** (`/api/feed`, `/api/subscriptions`, …) :
les composants clients n'ont pas été réécrits.

Seule exception explicite : `/api/auth/register`, déclaré séparément car
`/api/auth/[...nextauth]` capterait sinon la requête.

## 6. Retour arrière

L'ancienne application reste exécutable en théorie (code Prisma intact,
`prisma/dev.db` intacte), mais les routes Next.js correspondantes ont été
supprimées : **le retour arrière passe par la restauration du dépôt**.

La base PostgreSQL peut être recréée à tout moment :

```powershell
cd backend
php artisan migrate:fresh --force
php artisan db:seed --force
php artisan goul:import-legacy
```
