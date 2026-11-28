# Tests et validation

## 1. Tests automatisés du backend

Commande :

```powershell
cd backend
$env:PHPRC='D:\startup\.dev'
php artisan test
```

**Résultat constaté : 107 tests, 393 assertions, 0 échec** (~19 s).

Base utilisée : `goulcommunity_test` (PostgreSQL), recréée par `RefreshDatabase`.
Les tests ne touchent jamais la base de développement.

| Fichier | Ce qui est prouvé |
|---|---|
| `AuthenticationTest` (13) | connexion valide/invalide, e-mail insensible à la casse, compte désactivé (403), **empreinte héritée `$2a$` acceptée puis re-hachée**, inscription → `STUDENT` + jeton, doublon d'e-mail rejeté, `/auth/me` protégé, mise à jour de profil, changement de mot de passe exigeant l'ancien, déconnexion révoquant le jeton |
| `SubscriptionIndependenceTest` (8) | suivre un établissement **ne crée pas** d'abonnement à ses clubs ; abonnement club indépendant ; doublon idempotent (1 seule ligne, compteur +1) ; désabonnement décrémentant sans passer sous 0 ; page inactive refusée ; cloisonnement par utilisateur |
| `NotificationTargetingTest` (8) | publication établissement → **uniquement** ses abonnés ; publication club → **uniquement** ses abonnés, même si l'utilisateur suit aussi l'établissement ; auteur non notifié ; `notifySubscribers=false` et brouillon → aucune notification ; **état de lecture strictement individuel** ; « tout marquer comme lu » ; liste avec publication jointe |
| `PagePermissionTest` (13) | étudiant ne peut pas publier ; président publie sur son club ; **autorité club ≠ autorité établissement** ; affectation inactive sans effet ; **impossible de modifier ses propres droits** ; **impossible d'attribuer un rôle aux permissions supérieures aux siennes** ; rôle hors périmètre refusé ; **dernier responsable non révocable** ; équipe illisible par un non-membre ; annonce exigeant `SEND_ANNOUNCEMENT` ; routes admin fermées ; certification réservée au super admin |
| `ManagerWorkspaceTest` (6) | un gestionnaire sans `MANAGE_ACCESS` **peut** consulter son équipe mais **pas** déléguer ; `scope=manage` renvoie les brouillons aux seuls détenteurs de `PUBLISH_POST` ; visiteur anonyme refusé sur les brouillons ; boîte de réception des affiliations d'établissement soumise à `VALIDATE_AFFILIATION` ; le demandeur ne peut pas accepter sa propre demande |
| `AdminDirectoryTest` (4) | les agrégats du back-office portent sur **tout le catalogue** (3 fiches, page de 2 → `stats.total = 3`) et non sur la page affichée ; la page 2 renvoie d'autres lignes ; filtres pays/ville exécutés côté serveur ; back-office fermé aux non-administrateurs |
| `ClubLocationTest` (2) | un club rattaché **hérite du pays et de la ville de son établissement** (`institution.country` / `institution.city`), ce qui rend possible le filtre par continent ; un club indépendant conserve sa propre localisation |
| `InstitutionImportTest` (9) | import CSV : création (en-têtes français, séparateur `;`), **doublons ignorés** puis **mis à jour sur demande** sans créer de seconde fiche, **doublon détecté par sigle** quand le libellé diffère, **doublon probable signalé et non créé** (« Nom » vs « Nom (SIGLE) ») puis **imposable par `force_similar`**, lignes invalides **signalées avec leur numéro** sans perdre les lignes valides, `dry_run` qui n'écrit rien, fichier sans colonne `name` refusé (422), import interdit aux non-administrateurs |
| `BlogTest` (6) | API des publications : articles publiés de **toutes** les pages (institution + club), **filtre par type**, **recherche** sur le titre et le contenu, fiche avec sa source, **brouillon ni listé ni lisible** (404), **pagination** |
| `BlogArticleTest` (8) | blog éditorial : seuls les articles **publiés** sont listés, lecture par **slug** avec incrément des vues, **brouillon invisible** (404), rédaction par l'administrateur (slug généré, chapeau dérivé, publication datée), **dépublication** qui retire l'article du blog, **slugs uniques**, écriture **interdite aux non-admins**, titre obligatoire |
| `RotateDemoPasswordsTest` (3) | rotation des comptes de démonstration : mot de passe effectivement remplacé, `--dry-run` qui n'écrit rien, comptes absents ignorés sans échec |
| `PostLifecycleTest` (11) | brouillon invisible publiquement ; publication visible ; passage brouillon → publié : date posée, **une seule** notification même après nouvelle sauvegarde ; auteur peut éditer ; tiers refusé ; suppression en cascade des notifications ; normalisation des médias ; ancien format JSON `image` exposé en `media` ; lecture créant un `ReadReceipt` |
| `DirectorySearchTest` (15) | recherche **insensible aux accents** (« Universite de Lome » → « Université de Lomé ») ; prise en compte du sigle et des alias multilingues ; classement préfixe d'abord ; filtres pays + type ; **filtre par continent** et combinaison continent + pays ; **filtre par niveau de diplôme** (`program=master`) ; **filtre par domaine** ; **villes d'un pays** et **villes d'un continent** (`/institutions/cities`, le pays l'emportant sur le continent) ; facettes pays/types/domaines/programmes/continents avec **noms de pays et territoires** ; filtre « vérifiés uniquement » ; **pagination exécutée côté serveur** (25 lignes, pages de 10) ; établissements inactifs masqués ; accès par slug |

### Ce qui n'est **pas** couvert

- Upload de fichiers (aucun test automatisé ; validé manuellement, voir § 3).
- Composants React (aucun test de rendu : ni Jest, ni Testing Library).
- Parcours navigateur (pas d'E2E Playwright).
- Envoi d'e-mails (pas de flux de réinitialisation implémenté).

## 2. Tests de fumée de bout en bout

Deux scripts, à lancer serveurs démarrés.

```powershell
pwsh -File scripts/smoke-web.ps1    # pile complète + authentification
pwsh -File scripts/smoke-roles.ps1  # accès par rôle
```

### `smoke-web.ps1` — résultat constaté

| Contrôle | Résultat |
|---|---|
| `/`, `/etablissements`, `/clubs`, `/recherche?q=ESGIS` répondent 200 | OK |
| `/etablissements/universite-de-lome` affiche les données migrées | OK |
| `/dashboard`, `/admin`, `/gestion/...` redirigent un visiteur anonyme | OK |
| `/api/feed` sans session → 401 | OK |
| CSRF NextAuth puis connexion par identifiants | OK |
| La session expose le rôle **sans exposer le jeton Sanctum** | OK |
| `/api/users/me` via le proxy BFF avec le jeton serveur | OK |
| `/dashboard` rendu connecté | OK |

### `smoke-roles.ps1` — résultat constaté

| Profil | Vérifié |
|---|---|
| Super admin | `/admin`, `/admin/etablissements`, `/admin/utilisateurs`, `/dashboard` → 200 |
| Président de club | ses 3 pages de gestion → 200 ; `/admin` → 307 ; `/dashboard` → 200 |
| Gestionnaire d'établissement | gestion + publications → 200 |
| Étudiant | 5 pages du dashboard → 200 ; `/admin` → 307 ; gestion d'un club tiers → **404** (pas 403 : aucune fuite d'existence) |

## 3. Vérifications manuelles complémentaires

- **Annuaire mondial** : `GET /etablissements` affiche « 32 298 établissements
  référencés dans 223 pays », 24 cartes par page ; `?country=TG` ne renvoie que le
  Togo ; `?q=Universite+de+Lome` retrouve « Université de Lomé (UL) » malgré
  l'absence d'accents ; `?page=2` renvoie une page différente.
- `GET /admin/institutions` renvoie `total = 32 298` et une recherche serveur
  (`?q=Tsinghua` → 4 résultats) : le back-office n'est plus limité aux 300
  premières fiches.
- Une fiche importée sans description (`/etablissements/tsinghua-university-cn`)
  s'affiche correctement (200).
- Les 8 comptes documentés se connectent via l'API (testé un par un).
- `GET /posts?scope=manage` renvoie bien les brouillons au président ; la même
  requête anonyme sur `status=DRAFT` renvoie **403**.
- Les compteurs d'abonnés des données migrées sont cohérents avec le nombre
  d'abonnements en base (aucun négatif possible : contrainte `CHECK`).
- `npm run build` : compilation réussie, 26 routes générées, aucune erreur TypeScript.
- `npx tsc --noEmit --incremental false` : 0 erreur.

## 4. Ce qui reste à tester avant une mise en production

1. Tests de charge sur `/feed` et `/notifications` (les requêtes sont paginées mais
   non mises en cache).
2. Comportement de la recherche au-delà de 100 000 établissements (index trigramme).
3. Test d'upload de chaque type MIME autorisé.
4. Vérification du rendu mobile réel (sidebars sans tiroir alternatif).
5. Rotation des jetons Sanctum et politique d'expiration.
6. Sauvegarde/restauration PostgreSQL.
