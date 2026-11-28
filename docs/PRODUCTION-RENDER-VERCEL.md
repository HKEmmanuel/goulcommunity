# Mise en ligne — Render (API) + Vercel (client)

> **État actuel : en ligne et vérifié.**
>
> | | |
> |---|---|
> | API | https://goulcommunity.onrender.com/api/v1/health |
> | Client | https://goulcommunity.vercel.app |
> | Base | Render PostgreSQL 18, `goulcommunity_db` (expire le 28/12/2026) |
> | Données | 95 établissements togolais importés |
> | Administrateur | `admin@goulcommunity.tg` (mot de passe communiqué hors dépôt) |

Objectif : une instance accessible sur Internet pour tester avec de vrais
utilisateurs. **API sur Render**, **client sur Vercel**, **PostgreSQL sur Render**.

Le dépôt contient déjà ce qu'il faut :

| Fichier | Rôle |
|---|---|
| `backend/Dockerfile` | image de l'API (PHP 8.2 + Apache, racine sur `public/`) |
| `backend/docker/start.sh` | port dynamique, migrations au démarrage |
| `render.yaml` | blueprint : service web + base PostgreSQL + variables |

> Je ne peux pas créer les comptes ni cliquer dans les tableaux de bord : les étapes
> ci-dessous sont à faire depuis votre navigateur. En revanche, une fois les deux
> services en ligne, je peux **vérifier chaque URL, le parcours d'inscription et les
> permissions** depuis ici.

---

## 1. Render — API + base

1. **Render → New + → Blueprint**
2. Sélectionner le dépôt `HKEmmanuel/goulcommunity`, branche `main`.
3. Render lit `render.yaml` et annonce : 1 service web `goulcommunity-api` + 1 base
   `goulcommunity-db`.
4. Il demande la variable **`APP_KEY`** (`sync: false`). Générez-la **localement** :

   ```bash
   php -r "echo 'base64:'.base64_encode(random_bytes(32)), PHP_EOL;"
   ```

   Collez la valeur (elle commence par `base64:`). Elle doit rester stable : la
   changer déconnecte tout le monde.
5. **Apply**. Le premier build prend 5 à 10 minutes (composer + extensions PHP).
6. Notez l'URL du service, de la forme `https://goulcommunity-api.onrender.com`.

### Préparer la base (une seule fois)

Render → service `goulcommunity-api` → onglet **Shell** :

```bash
php artisan db:seed --force                       # rôles/permissions + catégories
php artisan goul:create-admin vous@example.com    # mot de passe affiché une fois
```

> Les comptes de démonstration du README **n'existent pas** ici : la base est neuve,
> et c'est voulu pour des tests avec de vrais utilisateurs.

### Données de l'annuaire

Le plus simple pour commencer : le Togo.

1. Ouvrir `https://<votre-client>.vercel.app/exemples/etablissements-togo-2025-2026.csv`
   (téléchargement) — ou le fichier du dépôt `docs/exemples/…`.
2. Se connecter au back-office, **Établissements & Annuaire → Importer un fichier**,
   déposer le CSV, cocher **Simulation** d'abord, puis importer.
3. Pour le monde entier : `php artisan goul:import-ror --file=…` depuis le Shell,
   après avoir déposé le CSV ROR sur le service (plusieurs minutes).

---

## 2. Vercel — client Next.js

1. **Vercel → Add New → Project** → importer `HKEmmanuel/goulcommunity`.
2. Framework détecté : **Next.js**. Racine du projet : la racine du dépôt (pas `src/`).
3. Variables d'environnement (Production **et** Preview) :

| Variable | Valeur |
|---|---|
| `API_BASE_URL` | `https://goulcommunity-api.onrender.com/api/v1` |
| `AUTH_SECRET` | `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `AUTH_TRUST_HOST` | `true` |
| `NEXTAUTH_URL` | `https://<votre-projet>.vercel.app` |
| `API_TIMEOUT_MS` | `25000` (l'offre gratuite Render se met en veille : le premier appel est lent) |

4. **Deploy**. Le build ne dépend pas de l'API (vérifié), il aboutit même si
   l'API est endormie.

---

## 3. Boucler la configuration

Une fois l'URL Vercel connue, revenez sur **Render → goulcommunity-api → Environment** :

| Variable | Valeur |
|---|---|
| `FRONTEND_URL` | `https://<votre-projet>.vercel.app` |
| `MEDIA_URL` | `https://goulcommunity-api.onrender.com/storage` |

Enregistrez : Render redéploie automatiquement.

---

## 4. Vérifications en ligne

| Contrôle | Attendu |
|---|---|
| `https://goulcommunity-api.onrender.com/api/v1/health` | `{"status":"ok"}` |
| `https://<client>.vercel.app/` | page d'accueil, compteurs |
| `/etablissements` | annuaire, filtres continent/pays/ville, drapeaux |
| `/blog` | article de bienvenue (ou état vide propre) |
| `/auth/inscription` puis connexion | tableau de bord accessible |
| `/admin` avec le compte créé | back-office, import CSV |

Transmettez-moi les deux URL : je rejoue les contrôles et les suites de fumée
contre la production, et je vous dis précisément ce qui passe ou casse.

---

## 5. Limites à connaître (offres gratuites)

| Limite | Effet | Contournement |
|---|---|---|
| Render met le service en veille après ~15 min | premier appel lent (30-60 s) | passer au plan payant, ou maintenir l'API éveillée par un ping périodique |
| Disque éphémère | les **images téléversées disparaissent** à chaque redéploiement | disque persistant Render (payant) ou stockage S3 |
| Les offres gratuites sont limitées dans le temps | la base peut expirer | vérifier les conditions Render au moment du déploiement ; prévoir une sauvegarde (`scripts/export-db.ps1` en local, `pg_dump` en ligne) |
| Une seule instance API | pas de file d'attente ni de cache partagé | suffisant pour des tests utilisateurs |

---

## 6. Sécurité avant d'ouvrir plus largement

- [ ] `APP_DEBUG=false`, `APP_ENV=production` (déjà dans le blueprint) ;
- [ ] `APP_KEY` propre à la production, jamais réutilisée du local ;
- [ ] administrateur créé avec un mot de passe fort, non partagé ;
- [ ] vérifier qu'aucun compte de démonstration n'existe (`SELECT email FROM users;`) ;
- [ ] sauvegarde de la base avant chaque import massif.
