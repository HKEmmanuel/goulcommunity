# API GOULCOMMUNITY — guide d'intégration

API REST Laravel 12, consommée par le site Next.js **et** par l'application Flutter.
Un seul backend, un seul contrat.

---

## 1. Environnements

| Environnement | Base | Notes |
|---|---|---|
| **Production** | `https://goulcommunity.onrender.com/api/v1` | Instance Render gratuite : elle s'endort après 15 min d'inactivité. Le **premier appel peut prendre 20 à 40 s**. Prévoir un timeout client ≥ 30 s et un écran de chargement |
| **Local** | `http://127.0.0.1:8010/api/v1` | `php artisan serve` + PostgreSQL local |

Il n'y a **pas d'environnement de recette séparé** aujourd'hui : les tests se font sur la production. À prévoir avant le lancement public.

Attention : `https://goulcommunity.onrender.com/api` (sans `/v1`) ne renvoie rien. L'API commence à `/api/v1`.

### En-têtes communs

```
Accept: application/json
Content-Type: application/json      (sauf multipart pour les fichiers)
Authorization: Bearer <token>        (routes protégées uniquement)
```

---

## 2. Authentification

Jeton **Sanctum** en `Authorization: Bearer <token>`.

| Méthode | Chemin | Auth | Rôle |
|---|---|---|---|
| `POST` | `/auth/register` | non | Créer un compte → renvoie `{token, user}` |
| `POST` | `/auth/login` | non | Connexion → `{token, user}` |
| `GET` | `/auth/me` | oui | Profil courant → `{user}` |
| `PATCH` | `/auth/me` | oui | Mettre à jour son profil |
| `POST` | `/auth/logout` | oui | Révoquer le jeton courant |
| `POST` | `/auth/forgot-password` | non | Demander un lien (réponse neutre) |
| `POST` | `/auth/reset-password` | non | Appliquer un nouveau mot de passe |
| `GET` | `/auth/username-suggestion` | non | Proposer un nom d'utilisateur libre |

### Connexion

```http
POST /auth/login
{
  "email": "etudiant@example.tg",
  "password": "MotDePasse1",
  "device": "Pixel 7"
}
```

```json
{
  "token": "12|abcdef...",
  "user": {
    "id": "cuqhzdqe1a6ijizp3elw4e5t3",
    "email": "etudiant@example.tg",
    "username": "etudiant_tg",
    "firstName": "Amadou",
    "lastName": "Kone",
    "fullName": "Amadou Kone",
    "avatar": null,
    "systemRole": "STUDENT",
    "isActive": true,
    "emailVerified": false,
    "country": "TG"
  }
}
```

> **Durée de vie du jeton : illimitée aujourd'hui** (`sanctum.expiration = null`).
> Un jeton volé reste valable jusqu'à `POST /auth/logout`. Un changement est à
> l'étude ; d'ici là, stockez-le dans le Keychain / Keystore et déconnectez-vous
> explicitement.

### Erreurs d'authentification

| Code | Cas |
|---|---|
| `401` | jeton absent, invalide ou révoqué |
| `403` | compte désactivé (`isActive = false`) |
| `422` | identifiants incorrects, ou validation échouée |

---

## 3. Conventions

### Pagination

Pas de `meta` Laravel : chaque collection renvoie sa propre enveloppe.

```json
{ "institutions": [ … ], "total": 30911, "page": 1, "perPage": 24 }
```

Le blog ajoute `lastPage` :

```json
{ "articles": [ … ], "total": 2, "page": 1, "perPage": 12, "lastPage": 1 }
```

Paramètres : `?page=2&per_page=24` (`per_page` plafonné à 100).

### Erreurs de validation

```json
{
  "message": "The email field is required. (and 1 more error)",
  "errors": { "email": ["Le champ email est obligatoire."] }
}
```

### Dates et identifiants

Dates ISO 8601 (`2026-12-06T10:15:00.000000Z`). Identifiants : chaînes ULID de
26 caractères, **jamais des entiers** — ne les parsez pas en `int`.

---

## 4. Établissements

### Liste et filtres

```http
GET /institutions?q=ESGIS&country=TG&city=Lomé&type=UNIVERSITE&domain=Informatique&page=1&per_page=24&sort=name
```

| Paramètre | Effet |
|---|---|
| `q` | recherche plein texte (nom, sigle, ville) — accents ignorés |
| `continent` | code continent (`AF`, `EU`, …) |
| `country` | code ISO à 2 lettres |
| `city` | ville exacte |
| `type` | `UNIVERSITE`, `GRANDE_ECOLE`, `INSTITUT`, `CENTRE_FORMATION`, … |
| `category` | slug ou identifiant de catégorie |
| `program`, `domain` | filière, domaine |
| `verified=1` | uniquement les fiches vérifiées |
| `sort` | `name`, `recent`, `subscribers` |

Réponse : `{ institutions: [...], total, page, perPage }`.

Chaque fiche contient : `id, name, acronym, slug, logo, coverImage, description,
longDescription, type, motto, foundedYear, city, country, countryName, latitude,
longitude, phone, email, website, socialLinks, programs, domains,
verificationStatus, subscriberCount, category, clubsCount`.

### Fiche détaillée

```http
GET /institutions/{slug}
```

```json
{
  "institution": {
    "id": "abc…",
    "slug": "esgis",
    "name": "ESGIS",
    "type": "GRANDE_ECOLE",
    "city": "Lomé",
    "country": "TG",
    "countryName": "Togo",
    "verificationStatus": "VERIFIED",
    "subscriberCount": 12,
    "clubs": []
  }
}
```

### Autres

| Méthode | Chemin | Usage |
|---|---|---|
| `GET` | `/institutions/facets` | compteurs par pays et par continent (pour les filtres) |
| `GET` | `/institutions/cities?country=TG` | villes d'un pays |
| `GET` | `/institutions/search?q=…` | recherche rapide (`{institutions}`) |
| `GET` | `/institutions/{id}/affiliations` | clubs rattachés |

---

## 5. Clubs

| Méthode | Chemin | Auth |
|---|---|---|
| `GET` | `/clubs?q=&country=&city=&category=&sort=subscribers` | non |
| `GET` | `/clubs/{slug}` | non |
| `POST` | `/clubs` | oui |
| `PATCH` | `/clubs/{id}` | oui (responsable) |
| `GET` | `/clubs/{id}/affiliations` | oui |

Réponse de liste : `{ clubs: [...], total, page, perPage }`.
Champs : `id, name, slug, logo, coverImage, description, motto, country, city,
subscriberCount, isOfficial, verificationStatus, category, institution`.

---

## 6. Abonnements

| Méthode | Chemin | Effet |
|---|---|---|
| `POST` | `/subscriptions` | `{ targetType: "CLUB" \| "INSTITUTION", targetId }` |
| `DELETE` | `/subscriptions/{id}` | se désabonner |
| `GET` | `/subscriptions` | `{ subscriptions: [...] }` |

---

## 7. Publications

| Méthode | Chemin | Auth |
|---|---|---|
| `GET` | `/posts?per_page=20` | oui |
| `POST` | `/posts` | oui (responsable de page) |
| `PATCH` | `/posts/{id}` | oui |
| `DELETE` | `/posts/{id}` | oui |

Réponse : `{ posts: [...], total, page, perPage }`.

---

## 8. Blog

| Méthode | Chemin | Auth |
|---|---|---|
| `GET` | `/blog-articles?category=&page=` | non |
| `GET` | `/blog-articles/categories` | non |
| `GET` | `/blog-articles/{slug}` | non (incrémente `viewCount`) |

Réponse : `{ articles: [...], total, page, perPage, lastPage }`.
Champs : `id, slug, title, excerpt, coverImage, category, tags, publishedAt, viewCount, author`.

---

## 9. Fil d'actualité et notifications

| Méthode | Chemin | Auth |
|---|---|---|
| `GET` | `/feed` | oui |
| `GET` | `/notifications` | oui |
| `PATCH` | `/notifications/{id}/read` | oui |
| `PATCH` | `/notifications/read-all` | oui |

---

## 10. Téléversement de fichiers

**Les images ne transitent pas par l'API en lecture** : les réponses contiennent
des URL absolues (`https://goulcommunity.onrender.com/storage/…`). Affichez-les
directement.

Pour **envoyer** un fichier (logo, bannière, image de publication) :

1. `POST /uploads/token` → `{ token }` (jeton court, 15 min, capacité `upload`).
2. `POST /uploads` en `multipart/form-data`, champ **`file`**, avec
   `Authorization: Bearer <ce jeton>`.
3. Réponse : `{ url, name, size, type }`.

Limites : 20 Mo, types `jpg, jpeg, png, webp, gif, svg, pdf, mp4, webm`.

> **Stockage actif : Cloudflare R2.** Les fichiers ne disparaissent plus aux
> déploiements. L'URL renvoyée (`https://pub-….r2.dev/uploads/…`) est absolue et
> publique : affichez-la directement. L'application n'a aucun changement à faire.

---

## 11. Notifications push (FCM)

**Actif.** L'application enregistre son jeton FCM, le serveur envoie le push à
chaque nouvelle publication des pages suivies.

```http
POST /devices
{ "token": "<fcm-token>", "platform": "android" | "ios" }
→ 201 { "success": true, "device": { "id": "…", "platform": "android" } }

DELETE /devices/{token}
→ 200 { "success": true }

POST /auth/logout
{ "deviceToken": "<fcm-token>" }     ← retire aussi le jeton d'appareil
```

Le message push arrive avec :

```json
{ "data": { "postId": "…", "pageType": "CLUB", "pageId": "…" },
  "notification": { "title": "<titre de la publication>", "body": "<début du texte>" } }
```

Les jetons refusés par FCM (`UNREGISTERED`) sont supprimés automatiquement.

---

## 12. Comptes de test

| Rôle | Identifiant | Mot de passe |
|---|---|---|
| Super administrateur | `admin@goulcommunity.tg` | voir le gestionnaire de mots de passe |
| Modérateur | `moderateur@goulcommunity.tg` | idem |
| Responsable d'établissement | `recteur@univ-lome.tg` | idem |
| Responsable de club | `president.techclub@esgis.org` | idem |
| Trésorier de club | `tresorier.robotique@univ-lome.tg` | idem |

Les comptes de démonstration publics ont été désactivés.

---

## 13. Collection Postman

`docs/postman/GOULCOMMUNITY.postman_collection.json` — **67 requêtes**, générée
depuis `routes/api.php`. Variables : `baseUrl` et `token`.

Import : Postman → *Import* → sélectionner le fichier. Renseignez `token` via
`POST /auth/login`, ou collez-le dans la variable de collection.

---

## 14. Limites et pièges connus

| Sujet | Comportement |
|---|---|
| Instance Render gratuite | endormissement après 15 min, premier appel 20–40 s |
| Déconnexion | le jeton reste valide tant que `POST /auth/logout` n'est pas appelé |
| `per_page` | plafonné à 100 |
| `forgot-password` | limité à 6 requêtes/minute par IP |
| Identifiants | ULID, pas d'entiers |
| Envoi d'e-mails | non configuré : la réinitialisation répond « demande enregistrée » sans envoyer de lien |

---

## 15. Revendication de page

Un utilisateur ne choisit **jamais** son rôle à l'inscription (tous les comptes
naissent `STUDENT`). Il déclare représenter une page, un administrateur vérifie,
puis le rôle de page est accordé.

### Déposer une demande

```http
POST /claims
{ "pageType": "CLUB", "pageId": "<id>", "requestedRole": "CLUB_PRESIDENT",
  "jobTitle": "Président", "motivation": "…", "proofUrl": "https://…" }
```

Réponse `201 : { claim: { id, status: "PENDING", … } }`.
Une seconde demande en attente pour la même page est refusée (`409`).

### Suivre ses demandes

```http
GET /claims/mine      → { claims: [ … ] }
```

### File de validation (administrateur)

```http
GET /admin/claims?status=PENDING        (ou ALL, APPROVED, REJECTED)
PATCH /admin/claims/{id}  { "decision": "APPROVED" }
PATCH /admin/claims/{id}  { "decision": "REJECTED", "rejectionReason": "…" }
```

Approuver crée le rôle de page (`user_page_roles`) et fait passer le compte en
`CLUB_LEADER` ou `INSTITUTION_ADMIN` **s'il n'avait qu'un rôle étudiant** : un
privilège existant n'est jamais rétrogradé.

---

## 16. Connexion Google

```http
POST /auth/google
{ "idToken": "<id_token du SDK Google>", "device": "android" }
→ { "token": "…", "user": { … } }
```

Le serveur vérifie le jeton auprès de Google (`oauth2.googleapis.com/tokeninfo`),
contrôle sa destination (`aud` = client ID), retrouve le compte par e-mail
vérifié ou le crée, puis renvoie le **même format** que `/auth/login`.

Côté application, utilisez ce **Web client ID** comme `serverClientId` :

```
216020771177-3q8pf7poq480jh6b489ish8nvigipke4.apps.googleusercontent.com
```
