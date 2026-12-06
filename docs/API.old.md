# Référence de l'API — `/api/v1`

Authentification : `Authorization: Bearer <jeton Sanctum>`.
Les réponses sont en JSON. Les erreurs suivent le format Laravel :
`{ "message": "...", "errors": { "champ": ["..."] } }`.

Légende des colonnes **Accès** :
- `public` — aucune authentification ;
- `auth` — jeton requis (401 sinon) ;
- `page:PERM` — jeton **et** permission `PERM` sur la page visée (403 sinon) ;
- `admin` — rôle système `SUPER_ADMIN` (403 sinon).

## Authentification

| Méthode | Chemin | Accès | Description |
|---|---|---|---|
| POST | `/auth/register` | public (10/min) | Crée un compte étudiant. `{firstName,lastName,username,email,password}` → `{token,userId,user}` |
| POST | `/auth/login` | public (10/min) | `{email,password}` → `{token,user}`. 403 si compte désactivé. |
| POST | `/auth/logout` | auth | Révoque le jeton courant. |
| GET | `/auth/me` | auth | Profil complet. |
| PATCH | `/auth/me` | auth | Mise à jour du profil. `newPassword` exige `currentPassword`. |

Alias de compatibilité : `GET/PATCH /users/me` (même comportement).

## Annuaire

| Méthode | Chemin | Accès | Description |
|---|---|---|---|
| GET | `/institutions` | public | Filtres : `q, continent, city, country, type, category (slug), program, domain, verified, sort=name\|subscribers\|created, page, per_page`. `continent` accepte `AF, AN, AS, EU, NA, OC, SA` et se combine avec `country`. La recherche `q` ignore les accents et porte sur le nom, le sigle, les alias multilingues, la ville, le pays, les programmes et les domaines. `program` cible un niveau (`licence`, `master`, `ingenieur`, `doctorat`, `bts`), `domain` un domaine d'études. `type` accepte : `UNIVERSITE_PUBLIQUE`, `UNIVERSITE_PRIVEE`, `GRANDE_ECOLE`, `INSTITUT_SUPERIEUR`, `CENTRE_FORMATION`, `ETABLISSEMENT_SUPERIEUR`. Classement : préfixe, puis mot interne, puis tri demandé. |
| GET | `/institutions/facets` | public | Agrégations pour les filtres : `{total, countries:[{code,name,continent,count}], continents:[{code,name,count}], cities:[{name,country,count}], types:[{code,count}], domains:[{name,count}], programs:[{code,count}]}`. Calculées en SQL, mises en cache 10 min et invalidées à chaque écriture. |
| GET | `/institutions/cities?country=TG` ou `?continent=AF` | public | **Toutes** les villes d'un périmètre, les plus représentées d'abord (`{scope, country, continent, cities:[{name,count}]}`, 300 max, cache 10 min). `country` l'emporte sur `continent` quand les deux sont fournis. Aucune ville sans établissement n'est renvoyée. |
| GET | `/institutions/search?q=` | public | Autocomplétion (20 max). |
| GET | `/institutions/{slug\|id}` | public | Fiche + catégorie + clubs actifs. |
| POST | `/institutions` | admin | Création. |
| PATCH | `/institutions/{id}` | page:MANAGE_INFO | `verificationStatus` ignoré si non-admin. |
| GET | `/institutions/{id}/affiliations` | page:VALIDATE_AFFILIATION | Demandes de rattachement de clubs. |
| GET | `/clubs` | public | Filtres : `q, institution, category, city, verified, sort, page, per_page`. |
| GET | `/clubs/{slug\|id}` | public | Fiche publique (sans demandes d'affiliation). `institution` inclut `country` et `city`, dont un club sans localisation propre hérite. |
| GET | `/clubs/{id}/management` | page:MANAGE_INFO | Fiche de gestion (affiliations entrantes incluses). |
| POST | `/clubs` | auth | Création ; le créateur devient `CLUB_PRESIDENT` actif. |
| PATCH | `/clubs/{id}` | page:MANAGE_INFO | Mise à jour. |
| DELETE | `/clubs/{id}` | page:MANAGE_ACCESS | Suppression (cascade sur les publications). |
| GET | `/categories?type=` | public | Catégories `INSTITUTION` ou `CLUB`. |
| GET | `/search?q=` | public | Recherche unifiée établissements + clubs. |

## Abonnements

| Méthode | Chemin | Accès | Description |
|---|---|---|---|
| GET | `/subscriptions` | auth | Abonnements de l'utilisateur. |
| POST | `/subscriptions` | auth | `{pageType, pageId}`. `201` créé, `200` déjà abonné (idempotent). |
| DELETE | `/subscriptions?pageType=&pageId=` | auth | Désabonnement, compteur décrémenté sans passer sous 0. |

> Un abonnement cible **une seule** page : suivre un établissement ne crée jamais d'abonnement à ses clubs.

## Fil et publications

| Méthode | Chemin | Accès | Description |
|---|---|---|---|
| GET | `/feed?filter=unread\|all` | auth | Publications des pages suivies, avec `isRead` par utilisateur. |
| GET | `/posts` | public (+ jeton optionnel) | Filtres `pageType, pageId, type, q, status, scope=manage, page, per_page`. Sans `scope=manage`, seules les publications **publiées** sont renvoyées (fil, pages d'établissement et de club). `q` cherche dans le titre et le contenu ; `type` accepte `NEWS, ANNOUNCEMENT, EVENT, PRACTICAL, OFFICIAL`. |
| GET | `/blog-articles` | public | Articles **publiés** du blog éditorial. Filtres `q` (titre, chapeau, contenu), `category`, `page`, `per_page` (12 par défaut, 50 max). Renvoie `{articles, total, page, perPage, lastPage}` — sans le contenu complet. |
| GET | `/blog-articles/categories` | public | Catégories utilisées, avec leur nombre d'articles. |
| GET | `/blog-articles/{slug}` | public | Article complet + incrément de `viewCount`. Un brouillon renvoie **404** (sauf à son auteur ou à un administrateur, en prévisualisation). |
| GET | `/admin/blog-articles` | admin | Tous les articles, tous statuts. Filtres `q`, `status`, pagination. `stats:{drafts, published, total}`. |
| GET | `/admin/blog-articles/{id}` | admin | Article complet pour l'éditeur. |
| POST | `/admin/blog-articles` | admin | Création. `title` et `content` obligatoires ; slug généré puis dédupliqué ; `status=DRAFT\|PUBLISHED` ; chapeau dérivé du contenu s'il est absent. |
| PATCH | `/admin/blog-articles/{id}` | admin | Mise à jour partielle, publication (`publishedAt` posé) ou dépublication (remis à `null`). |
| DELETE | `/admin/blog-articles/{id}` | admin | Suppression définitive. |
| GET | `/posts/{id}` | public (+ jeton optionnel) | Crée un `ReadReceipt` si authentifié. Un brouillon n'est visible qu'aux détenteurs de `PUBLISH_POST`. |
| POST | `/posts` | page:PUBLISH_POST | `type=ANNOUNCEMENT` exige en plus `SEND_ANNOUNCEMENT`. |
| PATCH | `/posts/{id}` | auteur ou page:PUBLISH_POST | Notifie uniquement lors du passage brouillon → publié. |
| DELETE | `/posts/{id}` | auteur ou page:MODERATE/PUBLISH_POST | Supprime aussi notifications et états de lecture. |

## Notifications

| Méthode | Chemin | Accès | Description |
|---|---|---|---|
| GET | `/notifications` | auth | 50 dernières, avec la publication et `isRead`. |
| GET | `/notifications/count` | auth | Nombre de non-lus **de cet utilisateur**. |
| POST | `/notifications/read` | auth | `{postId}` ou `{markAll:true}`. |

## Équipe et délégation

| Méthode | Chemin | Accès | Description |
|---|---|---|---|
| GET | `/pages/{pageType}/{pageId}/roles` | membre actif de la page | `{team, assignableRoles, permissions, canManageAccess}`. |
| POST | `/pages/{pageType}/{pageId}/roles` | page:MANAGE_ACCESS | `{email, roleKey}`. Rôle remplacé s'il existe déjà. |
| DELETE | `/pages/{pageType}/{pageId}/roles?userId=` | page:MANAGE_ACCESS | Révocation. |
| GET | `/me/pages` | auth | Pages administrées, avec rôle, permissions et compteurs. |

Refus systématiques : rôle hors périmètre, rôle aux permissions supérieures aux siennes, modification de ses propres droits, retrait du dernier responsable.

## Affiliations

| Méthode | Chemin | Accès | Description |
|---|---|---|---|
| GET | `/clubs/{id}/affiliations` | page:MANAGE_INFO | Demandes sortantes + entrantes. |
| POST | `/clubs/{id}/affiliations` | page:MANAGE_INFO | `{targetType, targetId, message}`. |
| PATCH | `/clubs/{id}/affiliations/{affiliationId}` | cible:VALIDATE_AFFILIATION | `{status: ACCEPTED\|REJECTED, responseNote}`. |
| DELETE | `/clubs/{id}/affiliations/{affiliationId}` | page:MANAGE_INFO | Annule une demande en attente. |

## Administration

| Méthode | Chemin | Accès | Description |
|---|---|---|---|
| GET | `/admin/stats` | admin | Compteurs + 10 derniers journaux d'audit. |
| GET | `/admin/users` | admin | Filtres `q, role, isActive, page, per_page`. |
| POST | `/admin/users` | admin | Création d'un compte. |
| PATCH | `/admin/users/{id}` | admin | `isActive`, `systemRole`, identité. |
| POST | `/admin/users/{id}/roles` | admin | Attribue un rôle système. |
| DELETE | `/admin/users/{id}/roles` | admin | Repasse en `USER`. |
| GET | `/admin/institutions` | admin | Filtres `q, verificationStatus, continent, country, city, page, per_page` (50 par défaut, 200 max). Renvoie `{institutions, total, page, perPage, lastPage, stats:{total, countries, cities, verified}, categories}`. `stats` porte sur **tout le catalogue**, jamais sur la page courante. |
| POST | `/admin/institutions/import` | admin | Import CSV (multipart, champ `file`, 20 Mo max). Colonnes reconnues en français ou anglais ; `name` obligatoire, `country` en ISO 2. Options : `update_existing=1`, `dry_run=1`, `force_similar=1`. Renvoie `{report:{total,created,updated,skipped,similar,errors:[{line,message}],warnings:[{line,message,candidates}]}, dryRun, message}`. Une ligne dont le nom ressemble à une fiche existante (« Nom » vs « Nom (SIGLE) ») est **signalée et non créée**, sauf `force_similar`. Aucune ligne valide n'est perdue à cause d'une ligne invalide. |
| PATCH | `/admin/institutions/{id}` | admin | Certification / activation. |
| DELETE | `/admin/institutions/{id}` | admin | Suppression. |

## Médias

| Méthode | Chemin | Accès | Description |
|---|---|---|---|
| POST | `/uploads` | auth | `multipart/form-data` champ `file`. Types : jpg, jpeg, png, webp, gif, svg, pdf, mp4, webm. 20 Mo max → `{url,path,name,size,type}`. |

## Codes de statut

| Code | Signification |
|---|---|
| 200 / 201 | succès (201 = création) |
| 401 | jeton absent, invalide ou révoqué |
| 403 | authentifié mais non autorisé (permission, périmètre, auto-élévation) |
| 404 | ressource inexistante, ou page non administrée (aucune fuite d'existence) |
| 409 | conflit (demande d'affiliation déjà en attente) |
| 422 | validation échouée |
| 429 | limite de débit (auth : 10/min) |
| 503 | API momentanément indisponible (levé côté client Next.js) |
