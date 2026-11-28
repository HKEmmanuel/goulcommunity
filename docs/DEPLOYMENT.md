# Déploiement

> **Mise en ligne rapide (test avec des utilisateurs)** : Render pour l'API et
> PostgreSQL, Vercel pour le client — voir
> [PRODUCTION-RENDER-VERCEL.md](PRODUCTION-RENDER-VERCEL.md). Le présent document
> décrit le déploiement sur un serveur classique (VPS, mutualisé).

L'application se compose de **deux services** et d'une base :

| Élément | Rôle | Techno |
|---|---|---|
| `backend/` | API REST (source de vérité) | Laravel 12 · PHP 8.2+ · PostgreSQL · Sanctum |
| racine | Client web + proxy BFF | Next.js 16 · Node 20+ |
| PostgreSQL | Données | 13+ recommandé |

Le navigateur ne parle **jamais** directement à l'API : le client Next.js relaie les
appels côté serveur (`app/api/[...path]`). L'API doit donc être joignable **depuis le
serveur web**, pas nécessairement depuis le poste de l'utilisateur.

---

## 1. Préparation de la base

```sql
CREATE ROLE goul_app LOGIN PASSWORD '<mot de passe fort>';
CREATE DATABASE goulcommunity OWNER goul_app ENCODING 'UTF8';
```

L'application crée ses tables elle-même (migrations) ; l'utilisateur n'a besoin que
des droits sur sa base.

---

## 2. API Laravel

### Dépendances

```bash
cd backend
composer install --no-dev --optimize-autoloader
```

Extensions PHP nécessaires : `pdo_pgsql`, `mbstring`, `openssl`, `fileinfo`,
`ctype`, `json`, `tokenizer`, `xml`.

### Configuration

```bash
cp .env.example .env
php artisan key:generate          # renseigne APP_KEY (jamais committée)
```

Variables à renseigner dans `.env` :

| Variable | Valeur en production |
|---|---|
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_URL` | `https://api.example.com` |
| `MEDIA_URL` | `https://api.example.com/storage` (ou un CDN) |
| `FRONTEND_URL` | `https://app.example.com` (CORS, liens des e-mails) |
| `DB_CONNECTION` | `pgsql` |
| `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_USERNAME` / `DB_PASSWORD` | selon votre serveur |

### Schéma, rôles et données

```bash
php artisan migrate --force
php artisan db:seed --class=RolePermissionSeeder --force   # matrice de droits
php artisan storage:link                                   # médias téléversés
php artisan config:cache && php artisan route:cache
```

Compte administrateur (aucun mot de passe n'est codé en dur) :

```bash
php artisan goul:create-admin admin@example.com
```

Données de l'annuaire, si vous partez d'une base vide :

```bash
# 32 000 établissements depuis ROR (plusieurs minutes)
php artisan goul:import-ror --file=/chemin/ror.csv

# liste officielle togolaise 2025-2026 (via l'interface d'import CSV)
# ou : php artisan goul:rebuild-search  (après un import manuel)
```

### Serveur web (nginx)

La racine du site **doit** pointer sur `backend/public`.

```nginx
server {
    listen 443 ssl;
    server_name api.example.com;
    root /var/www/goulcommunity/backend/public;

    index index.php;
    client_max_body_size 25M;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        include fastcgi_params;
        fastcgi_pass unix:/run/php/php8.2-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
    }

    location ~ /\.(?!well-known).* { deny all; }
}
```

Droits d'écriture : `backend/storage` et `backend/bootstrap/cache` doivent appartenir
à l'utilisateur de PHP-FPM.

Aucun worker de file d'attente n'est nécessaire aujourd'hui : les notifications sont
envoyées de façon synchrone (voir `docs/ARCHITECTURE.md`).

---

## 3. Client Next.js

### Variables d'environnement

| Variable | Valeur |
|---|---|
| `API_BASE_URL` | `https://api.example.com/api/v1` |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `AUTH_TRUST_HOST` | `true` |
| `NEXTAUTH_URL` | `https://app.example.com` |
| `API_TIMEOUT_MS` | `10000` (optionnel) |

`AUTH_SECRET` signe le cookie de session qui transporte le jeton Sanctum : le changer
déconnecte tout le monde.

### Build et démarrage

```bash
npm ci
npm run build
npm start          # écoute sur le port 3000 par défaut
```

Sur Vercel : importer le dépôt, ajouter les variables ci-dessus, déployer. Le proxy
BFF étant exécuté côté serveur, Vercel doit pouvoir joindre l'API en HTTPS public.

---

## 4. Avant d'ouvrir au public

```bash
# 1. Renouveler les comptes de démonstration documentés
php artisan goul:rotate-demo-passwords --dry-run
php artisan goul:rotate-demo-passwords

# 2. Vérifier les réglages
#    APP_DEBUG=false · APP_ENV=production · HTTPS · sauvegardes automatiques
```

Les identifiants de démonstration sont publics dans la documentation : sans rotation,
n'importe qui pourrait se connecter avec le compte administrateur.

---

## 5. Vérification après déploiement

| Contrôle | Attendu |
|---|---|
| `GET https://api.example.com/api/v1/health` | `{"status":"ok"}` |
| `https://app.example.com/etablissements` | annuaire, filtres, drapeaux |
| `https://app.example.com/blog` | articles publiés |
| Connexion avec un compte réel | tableau de bord accessible |
| `POST /api/v1/uploads` (gestionnaire) | fichier accessible via `MEDIA_URL` |

Les scripts `scripts/smoke-web.ps1` et `scripts/smoke-roles.ps1` vérifient ces parcours
en local ; adaptez leurs URLs pour les rejouer contre un environnement déployé.

---

## 6. Limites à connaître

| Limite | Conséquence |
|---|---|
| Médias stockés sur le disque local (`backend/storage/app/public`) | Sur un hébergement éphémère, il faut un volume persistant (ou basculer vers S3 : `config/filesystems.php` + adapter `UploadController`) |
| Import ROR | ~32 000 lignes, plusieurs minutes ; à lancer hors heure de pointe |
| Un seul serveur d'API | Pas de file d'attente ni de cache partagé : l'application est prête pour un serveur, pas encore pour un cluster |
| Recherche | `ILIKE` + index trigram : suffisant à 32 000 lignes, à revoir au-delà |
