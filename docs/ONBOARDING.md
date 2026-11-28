# Rejoindre le projet (nouveau collaborateur)

Objectif : partir d'un dépôt cloné et arriver à une application qui tourne, tests
verts. Comptez **20 à 30 minutes**, dont l'essentiel en téléchargements.

---

## 1. Accès au dépôt

Le dépôt est **privé** : le propriétaire doit vous inviter.

> GitHub → le dépôt → **Settings** → **Collaborators** → **Add people** → votre
> compte GitHub, rôle **Write**.

Puis cloner :

```bash
git clone git@github.com:HKEmmanuel/goulcommunity.git
cd goulcommunity
```

Sans clé SSH : `git clone https://github.com/HKEmmanuel/goulcommunity.git` et
authentifiez-vous avec un jeton d'accès personnel (GitHub n'accepte plus le mot de
passe du compte).

---

## 2. Prérequis

| Outil | Version | Vérification |
|---|---|---|
| PHP | 8.2+ avec `pdo_pgsql`, `mbstring`, `openssl`, `fileinfo` | `php -v` |
| Composer | 2.x | `composer --version` |
| Node.js | 20+ | `node -v` |
| PostgreSQL | 13+ | `psql --version` |
| Git | 2.30+ | `git --version` |

Sous Windows, PHP n'est pas forcément dans le `PATH` : le projet le cherche par
défaut dans `D:\php\php.exe` (voir `-Php` des scripts). Ajustez si besoin.

---

## 3. Dépendances

```bash
npm install
cd backend && composer install && cd ..
```

`node_modules/` et `backend/vendor/` ne sont pas versionnés : c'est normal et
attendu.

---

## 4. Configuration

```bash
# API
cp backend/.env.example backend/.env
cd backend && php artisan key:generate && cd ..

# Client
cp .env.example .env.local
```

Générer `AUTH_SECRET` et le coller dans `.env.local` :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

`API_BASE_URL` doit valoir `http://127.0.0.1:8010/api/v1` en local.

Vérification automatique de tout ce qui précède :

```powershell
.\scripts\dev-setup.ps1 -CheckOnly
```

---

## 5. Base de données

**Windows** — le script crée un cluster privé au projet sur le port 5433 (aucun
conflit avec un PostgreSQL système) et les bases `goulcommunity` et
`goulcommunity_test` :

```powershell
.\scripts\dev-db.ps1
```

Les identifiants générés sont écrits dans `.dev/db-credentials.json` (ignoré par
Git). Reportez-les dans `backend/.env` (`DB_PASSWORD`, port **5433**).

**Autre système** — créez la base et le rôle vous-même, puis renseignez `DB_*`.

Ensuite :

```bash
cd backend
php artisan migrate
php artisan db:seed                       # rôles/permissions + catégories
php artisan goul:create-admin vous@example.com   # mot de passe affiché une fois
```

Aucun compte de démonstration n'est livré : les identifiants du `README` existent
uniquement sur l'instance de référence.

---

## 6. Données de l'annuaire (facultatif)

**Option la plus rapide — restaurer l'export de référence.** Le propriétaire du
dépôt produit une archive avec `scripts/export-db.ps1` (~4 Mo) et la joint à une
**Release GitHub** du dépôt privé. La restauration se fait en superutilisateur,
car l'extension `pg_trgm` ne peut pas être créée par le rôle applicatif :

```bash
pg_restore -h 127.0.0.1 -p 5433 -U postgres -d goulcommunity --no-owner --privilèges <fichier.dump>
```

On retrouve alors les 32 388 établissements, les comptes et les articles de blog.

**Sinon, import classique :**

| Objectif | Commande |
|---|---|
| Togo, liste officielle 2025-2026 (95 lignes) | interface → `/admin/etablissements` → **Importer un fichier** → `docs/exemples/etablissements-togo-2025-2026.csv` |
| Monde entier (~32 000 fiches, plusieurs minutes) | `php artisan goul:import-ror --file=/chemin/ror.csv` (fichier ROR v2, téléchargeable sur Zenodo) |

Sans import, l'annuaire est vide : c'est le comportement attendu.

---

## 7. Lancer l'application

Trois processus, trois terminaux :

```powershell
.\scripts\dev-db.ps1      # PostgreSQL 5433
.\scripts\dev-api.ps1     # API      http://127.0.0.1:8010
.\scripts\dev-web.ps1     # client   http://localhost:3000
```

---

## 8. Vérifier que tout fonctionne

```powershell
cd backend; php artisan test     # 107 tests
cd ..; npx tsc --noEmit          # types du client
.\scripts\smoke-web.ps1          # parcours publics + connexion
.\scripts\smoke-roles.ps1        # permissions par rôle
```

Puis ouvrir `http://localhost:3000/etablissements`, `/blog` et `/admin` avec le
compte administrateur créé à l'étape 5.

---

## Ce qui n'est **pas** dans le dépôt

| Élément | Pourquoi |
|---|---|
| `node_modules/`, `backend/vendor/` | régénérés par `npm install` / `composer install` |
| `.env`, `.env.local` | secrets locaux |
| `.dev/` | cluster PostgreSQL, données ROR, exports, fichiers temporaires |
| La base de données | les 32 000 établissements s'importent (étape 6) |
| Les comptes de démonstration | créés localement (`goul:create-admin`) |

---

## Travailler à plusieurs sans se marcher dessus

- une branche par sujet : `git switch -c feat/filtre-continent`, puis **pull request** ;
- avant de pousser : `php artisan test` et `npx tsc --noEmit` ;
- une PR ne se fusionne que si les tests passent ;
- les migrations sont numérotées (`2026_01_01_001200_…`) : créez toujours la
  suivante, ne modifiez jamais une migration déjà publiée.
