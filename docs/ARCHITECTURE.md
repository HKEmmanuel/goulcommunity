# Architecture — GOULCOMMUNITY

## 1. Vue d'ensemble

```
┌────────────────────┐        ┌──────────────────────────┐        ┌──────────────┐
│  Navigateur        │  HTTP  │  Next.js 16 (apps/web)   │  REST  │ Laravel 12   │
│  React + Tailwind  │◄──────►│  RSC + BFF /api/*        │◄──────►│ API /api/v1  │
└────────────────────┘        └──────────────────────────┘ Bearer └──────┬───────┘
                                                                        │
                                                                    ┌───▼────┐
                                                                    │Postgres│
                                                                    └────────┘
                                                     (future app Flutter ┘)
```

- **Un seul backend** expose toutes les règles métier : Laravel.
- **Next.js** ne fait que du rendu et de la présentation ; il ne connaît ni la base, ni les règles de permission.
- **L'application Flutter** future consommera exactement la même API (`/api/v1/*`), avec les mêmes jetons Sanctum.

---

## 2. Monolithe modulaire (et non microservices)

Un seul déploiement Laravel, découpé en modules logiques par domaine :

| Module | Contenu | Dossier |
|---|---|---|
| **Auth** | inscription, connexion, profil, jetons | `app/Http/Controllers/Api/V1/AuthController.php`, `app/Http/Requests/Auth/*` |
| **Annuaire** | établissements, clubs, catégories, recherche | `InstitutionController`, `ClubController`, `DirectoryController` |
| **Abonnements** | suivi indépendant des pages | `SubscriptionController` |
| **Publications** | cycle de vie, ciblage des notifications | `PostController`, `app/Support/MediaPayload.php` |
| **Notifications** | boîte interne, état de lecture | `NotificationController` |
| **Accès** | rôles, permissions, délégation | `PageRoleController`, `app/Support/PageAccess.php`, `AccessDelegation.php` |
| **Administration** | back-office plateforme | `AdminController` |
| **Médias** | uploads validés | `UploadController` |

Règles de dépendance : un contrôleur peut appeler `app/Support/*`, jamais l'inverse. Aucun module n'accède aux tables d'un autre module autrement que par les modèles Eloquent partagés (`app/Models`).

---

## 3. Authentification (Sanctum)

1. Le formulaire de connexion appelle `signIn("credentials")`.
2. NextAuth appelle `POST /api/v1/auth/login` avec l'e-mail et le mot de passe.
3. Laravel vérifie `Hash::check`, renvoie un **jeton Sanctum** en clair.
4. NextAuth place ce jeton **dans le JWT chiffré** de session (cookie `httpOnly`). Il n'est jamais exposé au navigateur.
5. Chaque requête ultérieure du serveur Next.js ajoute `Authorization: Bearer <jeton>`.
6. Laravel résout l'utilisateur via le guard `sanctum` et applique ses propres autorisations.

Conséquences :
- Le client ne peut pas **choisir** l'identité avec laquelle il agit.
- Une révocation de jeton (`logout`, changement de mot de passe) invalide immédiatement l'accès.
- Aucune authentification par cookie côté API : pas de CSRF à gérer, et le mobile réutilisera le même mécanisme.

`GET /api/v1/auth/me`, `PATCH /api/v1/auth/me`, `POST /api/v1/auth/logout` sont les seuls points d'entrée de session.

---

## 4. Autorisations (côté serveur uniquement)

Le cœur est `app/Support/PageAccess.php`.

- Chaque autorité est **une ligne `user_page_roles` active** sur **une page précise**.
- `SUPER_ADMIN` : tout ; `MODERATOR` : `MODERATE` + `VIEW_STATS` seulement.
- Les rôles multiples sur une même page sont **additifs**.
- L'autorité sur un établissement **ne s'étend jamais** à ses clubs, et inversement.

`app/Support/AccessDelegation.php` empêche l'élévation de privilèges :

| Règle | Effet |
|---|---|
| Il faut `MANAGE_ACCESS` pour attribuer/révoquer | un simple gestionnaire ne peut pas déléguer |
| On ne peut attribuer qu'un rôle **dont les permissions sont un sous-ensemble des siennes** | impossible de créer un supérieur |
| Un rôle d'un autre périmètre est refusé | `INSTITUTION_OWNER` sur un club → 403 |
| Interdiction de modifier **ses propres** droits | pas d'auto-promotion |
| Le **dernier responsable actif** d'une page ne peut être retiré | pas de page orpheline |

Toutes ces règles sont couvertes par `tests/Feature/PagePermissionTest.php`.

---

## 5. Abonnements et notifications

```
Institution 1──n Club          (rattachement facultatif)
User n──n Page                 via subscriptions (pageType + institutionId XOR clubId)
Post n──1 Page                 (pageType + institutionId XOR clubId)
Notification n──1 User, n──1 Post   (+ ReadReceipt par utilisateur)
```

- `subscriptions` a **deux index uniques partiels** : `(userId, institutionId)` et `(userId, clubId)`. Un doublon est impossible, même en concurrence.
- Des contraintes `CHECK` garantissent qu'une ligne décrit **une seule** page, cohérente avec `pageType`.
- À la publication, `PostController::notifySubscribers()` crée une notification pour les abonnés **de cette page uniquement**, en excluant l'auteur, via `insertOrIgnore` (idempotent grâce à `UNIQUE(userId, postId)`).
- S'abonner à un établissement ne crée **jamais** d'abonnement à ses clubs.
- L'état de lecture est un `ReadReceipt` par `(userId, postId)` : il est strictement personnel.

Couvert par `SubscriptionIndependenceTest` et `NotificationTargetingTest`.

---

## 6. Format de l'API

- Préfixe : `/api/v1`.
- Champs en **camelCase** (héritage du schéma Prisma) pour que le frontend existant continue de fonctionner sans réécriture.
- Dates en ISO-8601 (chaînes), identifiants opaques de type cuid.
- Erreurs : `{ "message": "...", "errors": { "champ": ["..."] } }` (validation Laravel standard).
- Pagination : `?page=&per_page=` → `{ data, total, page, perPage }` selon la ressource.

Référence complète : `docs/API.md`.

---

## 7. Le frontend après migration

| Avant | Après |
|---|---|
| `import { prisma }` dans 13 composants serveur | `@/lib/api/endpoints` |
| 19 route handlers métier | **1 proxy** `app/api/[...path]/route.ts` + `app/api/auth/register/route.ts` |
| NextAuth = auth + métier | NextAuth = session chiffrée ; Laravel = auth + métier |
| Règles dans `lib/session.ts` | règles dans Laravel ; `lib/session.ts` ne fait que rediriger |

Points d'entrée :

- `src/lib/api/config.ts` — URL, délais, `ApiError`.
- `src/lib/api/server.ts` — client serveur (jeton, timeouts, erreurs).
- `src/lib/api/endpoints.ts` — **toutes** les fonctions typées, seul endroit où les URLs apparaissent.
- `src/lib/api/token.ts` — lecture du jeton Sanctum depuis la session chiffrée.
- `src/lib/api/proxy.ts` — transport BFF.

---

## 8. Base de données

PostgreSQL, 16 tables, identifiants `cuid` conservés à l'identique pour permettre la migration sans perte.

Contraintes ajoutées par rapport à SQLite (migration `2026_01_01_000700_add_integrity_constraints.php`) :

- index uniques partiels sur `subscriptions` et `user_page_roles` ;
- `CHECK` sur `posts` (exactement une page, date de publication si `PUBLISHED`, types et statuts valides) ;
- `CHECK` sur `subscriptions`, `user_page_roles`, `club_affiliation_requests` ;
- clés étrangères explicites avec `ON DELETE CASCADE` / `SET NULL` ;
- `jsonb` pour `posts.media` et `audit_logs.meta` ;
- compteurs d'abonnés contraints à `>= 0`.

---

## 9. Annuaire mondial (ROR)

L'annuaire ne repose pas sur des données saisies à la main : il est alimenté par le
**Research Organization Registry** ([ror.org](https://ror.org)), registre ouvert des
organisations de recherche, publié sous licence **CC0**. Les localisations
proviennent de **GeoNames** (**CC BY 4.0**), l'attribution est donc requise.

| Élément | Valeur |
|---|---|
| Source | `ror-data` v2.16 (CSV, 152 297 lignes, 39 Mo compressés) |
| Filtre | `types` contient `education` → **32 295** organisations |
| Importés | **32 298** établissements au total (dont 6 fiches du prototype) |
| Couverture | **223 pays** |
| Commande | `php artisan goul:import-ror` |

### Garanties de l'import

- **Idempotent** : chaque entrée est identifiée par son identifiant ROR
  (`institutions.externalId`, index unique partiel). Rejouer la commande n'ajoute rien.
- **Non destructif** : une fiche déjà rédigée dans la plateforme n'est jamais
  écrasée. Elle est *reliée* à son entrée de registre, par correspondance exacte
  puis par similarité (≥ 82 %) **restreinte au même pays**, ce qui rapproche
  « Université de Kara » de « University of Kara » sans fusionner deux
  établissements voisins.
- **Validé avant écriture** : `--dry-run` affiche un rapport complet.

### Champs ajoutés aux établissements

`externalId`, `externalSource`, `acronym`, `countryName`, `latitude`, `longitude`,
`aliases` (JSON des variantes multilingues) et `searchText`.

### Recherche à l'échelle

`unaccent` exigeant des droits superutilisateur sur PostgreSQL 12, la normalisation
est faite en PHP et stockée dans `searchText` (minuscules, sans accents,
alphanumérique). La recherche devient un simple `LIKE`, identique sur tous les
environnements, avec un classement par pertinence : préfixe, puis mot interne.

Le filtrage, les facettes (pays / villes / types / domaines) et la pagination sont calculés
**en SQL** (`GET /institutions/facets`), donc le navigateur ne reçoit que 24 lignes
à la fois. La barre de filtres (`InstitutionFilterBar`) reprend **le gabarit des
clubs** : carte arrondie, en-tête « Filtres dynamiques des établissements » avec
bouton Réinitialiser, puis trois champs numérotés et iconographiés — `1. Pays`
(autocomplétion), `2. Ville` (dépendante du pays), `3. Établissement (saisie
directe)` — suivis des pastilles de domaines, de niveau et du sélecteur de type,
et enfin un compteur en direct avec puces des filtres actifs.

Le comportement reste instantané (recherche texte anti-rebond 350 ms), mais chaque
changement réécrit l'URL : le rendu est serveur, les filtres sont partageables et
le bouton Retour fonctionne.

La liste « Ville » est chargée **par périmètre** (`GET /institutions/cities?country=XX`
ou `?continent=AF`, cache 10 min) : un top-N mondial ne contiendrait jamais les
villes d'un pays comme le Togo. Le pays l'emporte sur le continent quand les deux
sont fournis.

Le champ est un **sélecteur avec recherche** (`SearchableCitySelect`), identique à
celui des pays : liste déroulante, recherche par frappe, effectif réel affiché
côte à côte, et puces horizontales dans le back-office. **Aucune ville sans
établissement n'est proposée** et les compteurs ne sont jamais calculés sur la page
courante — deux défauts de la version précédente (des villes à « 0 » et des effectifs
limités aux 50 lignes chargées).

### Continents et territoires

Chaque établissement porte un **continent** (`institutions.continent` : `AF`, `AN`,
`AS`, `EU`, `NA`, `OC`, `SA`), rempli depuis la correspondance pays → continent de
**GeoNames** (`countryInfo.txt`, CC BY 4.0) — la même source que ROR pour les
localisations. Cette table est générée dans les deux langages par
`scripts/gen-continents.mjs` : `backend/app/Support/Continents.php` et
`src/lib/continents.ts` restent ainsi identiques.

Le filtre « Continent » restreint **à la fois** la liste des pays proposés et les
résultats (`?continent=EU` → 7 004 établissements). Sélectionner un continent remet
à zéro le pays et la ville, qui n'ont plus de sens.

**Territoires** : ils ne sont pas traités à part, et c'est volontaire. Hong Kong
(`HK`), Porto Rico (`PR`), La Réunion (`RE`), le Groenland (`GL`) ou le Kosovo (`XK`)
reçoivent le continent que GeoNames leur attribue (Asie, Amérique du Nord, Afrique,
Amérique du Nord, Europe). Ils apparaissent donc dans la liste des pays de leur
continent, avec leur drapeau et leur nom, et sont comptés dans « Pays & territoires ».
Ils ne figurent pas dans la liste de référence des 194 pays de `lib/geo` : c'est ce
qui les distingue d'un État, et ce qui permettrait d'ajouter un filtre « États
souverains uniquement » sans toucher aux données.

### Clubs

L'annuaire des clubs reprend **le même filtre de continent**, avec une différence
d'implémentation assumée : les clubs sont peu nombreux, le filtrage reste donc
**côté client** (`ClubDirectory`), sans pagination serveur. Le continent est déduit
du pays du club.

Les clubs du prototype n'ont pas de pays ni de ville propres : ils **héritent de la
localisation de leur établissement**, exposée par l'API
(`club.institution.country` / `club.institution.city`) et utilisée partout comme
repli (filtres, drapeau, carte). Un club sans établissement et sans localisation
n'apparaît pas quand un continent est sélectionné — c'est exact, sa position est
inconnue.

Les programmes et domaines sont inclus dans `searchText`, ce qui permet de filtrer
par niveau (`licence`, `master`, `ingenieur`, `doctorat`, `bts`) et par domaine sans
requête supplémentaire, tout en restant insensible aux accents.

---

## 10. Blog éditorial

Le blog (`/blog`, fiche `/blog/{slug}`) publie des **articles rédigés par la
plateforme**. Il est volontairement **séparé des publications de pages** : une
publication appartient à un établissement ou à un club, notifie ses abonnés et
disparaît avec sa page ; un article de blog appartient à la rédaction, a son propre
slug public et sa propre durée de vie.

| Aspect | Publication de page (`posts`) | Article de blog (`blog_articles`) |
|---|---|---|
| Propriétaire | un établissement ou un club | la plateforme |
| Qui écrit | les gestionnaires de la page | le super-administrateur |
| Notification des abonnés | oui | non |
| Adresse publique | page source / fil | `/blog/{slug}` |
| Cycle de vie | suit la page | brouillon → publié |

- Rédaction dans `/admin/blog` : liste (recherche, filtre par statut, statistiques),
  éditeur (titre, slug généré puis modifiable, chapeau, contenu, catégorie,
  mots-clés, couverture téléversée via `POST /uploads`), actions publier /
  repasser en brouillon / supprimer.
- Un brouillon n'est **ni listé ni accessible** (404), même par URL directe.
- Les pages publiques sont rendues **à chaque requête** (`force-dynamic`) : un
  article publié apparaît immédiatement, sans cache à purger.
- Les cartes (`components/blog/ArticleCard`) sont des composants serveur légers ;
  `PostCard`, réservé aux fils connectés, ne doit pas fuiter sur une page publique.
- L'éditeur reste un composant client : il appelle l'API par `fetch`, car
  `lib/api/endpoints` dépend de `next/headers` (serveur uniquement).

## 11. Limites connues de l'annuaire

| Limite | Détail |
|---|---|
| Couverture | ROR référence les organisations de recherche : **32 295** entités de type `education`. Certains établissements y figurent sous un autre nom, ou n'y figurent pas (ex. une université enregistrée via son institut de recherche). L'annuaire reflète donc le registre, il ne prétend pas à l'exhaustivité administrative de chaque ministère. |
| Homogénéité | Les entrées importées n'ont ni description, ni logo, ni filières : seuls le nom, le sigle, la ville, le pays, le site et la date de fondation sont fournis par ROR. Les fiches rédigées (les 6 du prototype) restent les seules complètes. |
| Catégorie `type` | ROR ne distingue pas université publique / privée / grande école / centre de formation. Les entrées importées portent le type neutre `ETABLISSEMENT_SUPERIEUR` ; les types qualifiés (`UNIVERSITE_PUBLIQUE`, `UNIVERSITE_PRIVEE`, `GRANDE_ECOLE`, `INSTITUT_SUPERIEUR`, `CENTRE_FORMATION`) restent disponibles pour les fiches renseignées. |
| Recherche | `LIKE '%…%'` sur 32 000 lignes : ~250 ms par requête. Un index trigramme est créé quand `pg_trgm` est disponible, mais le planificateur préfère un parcours séquentiel à cette taille. |
| Drapeaux | Les emojis drapeaux (🇹🇬) ne sont **pas** rendus par Windows, qui affiche les lettres régionales (« TG »). Les drapeaux sont donc des **SVG** servis depuis `public/flags` (jeu `flag-icons`, licence MIT, 271 fichiers, 1,8 Mo) et rendus par `CountryFlag`. La liste des codes disponibles est générée dans `lib/flag-codes.ts` : aucun `onError` côté client, un globe sert de repli. |
| Décompte des pays | Trois chiffres différents, tous exacts : **194** entrées dans la liste de référence locale (`lib/geo.ts`, pays et territoires usuels), **223** codes distincts réellement présents dans les données ROR (pays, territoires et zones : Hong Kong, Porto Rico, Kosovo, Sahara occidental…), et **195** États souverainement reconnus (193 membres de l'ONU + Vatican + Palestine) — soit **249** codes si l'on compte tous les territoires ISO 3166-1. L'interface parle donc de « pays et territoires » et affiche le nombre réel de codes présents. |
| Back-office | Liste paginée par le serveur (50 lignes par page, recherche et filtres pays/ville côté serveur). Les cartes de synthèse (total, pays, villes, vérifiés) sont calculées en SQL sur **tout le catalogue** : elles n'ont plus rien à voir avec le nombre de lignes affichées. Un **import CSV** (`POST /admin/institutions/import`) permet d'ajouter une liste d'établissements : en-têtes français ou anglais, séparateur `;` ou `,` détecté, encodage Windows corrigé, doublons ignorés (ou mis à jour sur demande), erreurs signalées ligne par ligne, et mode simulation. |
| Performance | Le serveur PHP intégré de développement ajoute ~220 ms de démarrage par requête. En production (php-fpm + OPcache), ce coût disparaît. |

---

## 12. Ce qui n'est pas fait

- Messagerie privée, groupes complexes (hors périmètre V1).
- Réinitialisation de mot de passe par e-mail (le lien mort a été retiré ; la procédure est manuelle).
- Notifications push (FCM) — l'API est prête à recevoir un canal supplémentaire.
- Application Flutter — l'API est conçue pour elle, mais aucune ligne de Flutter n'a été écrite.
- Pagination complète du back-office des établissements (recherche serveur en place).