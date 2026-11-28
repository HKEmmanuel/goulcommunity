# Développement — lancer GOULCOMMUNITY en local

## 1. Prérequis

| Outil | Version constatée sur la machine | Rôle |
|---|---|---|
| Node.js | 22.13.1 | client Next.js |
| PHP | 8.2.28 (CLI, `D:\php`) | API Laravel |
| PostgreSQL | binaires 12 (port dédié 5433) | base de données |
| Composer | *non disponible hors ligne* | **non requis** : `vendor/` est déjà présent |

> `vendor/` a été installé hors ligne à partir d'un cache local. Aucune commande
> `composer install` n'est nécessaire pour démarrer. Voir § 6 pour plus tard.

## 2. Trois processus

```powershell
# Terminal 1 — base de données (initialise puis démarre le cluster .dev/pgdata)
pwsh -File scripts/dev-db.ps1

# Terminal 2 — API Laravel (http://127.0.0.1:8010/api/v1)
pwsh -File scripts/dev-api.ps1

# Terminal 3 — client web (http://localhost:3000)
pwsh -File scripts/dev-web.ps1
```

Ces trois scripts doivent tourner **hors bac à sable** sur cette machine :
PHP a besoin d'écrire ses caches, et le moteur PostgreSQL d'utiliser ses canaux
internes Windows.

## 3. Variables d'environnement

### `backend/.env` (copie de `backend/.env.example`)

| Variable | Valeur locale | Rôle |
|---|---|---|
| `APP_KEY` | généré par `artisan key:generate` | chiffrement Laravel |
| `APP_URL` | `http://127.0.0.1:8010` | URL publique de l'API |
| `FRONTEND_URL` | `http://localhost:3000` | CORS |
| `DB_HOST/PORT/DATABASE/USERNAME/PASSWORD` | `127.0.0.1 / 5433 / goulcommunity / goul_app` | PostgreSQL |
| `HASH_VERIFY` | `false` | accepte les empreintes héritées `$2a$` |
| `MEDIA_URL` | `http://127.0.0.1:8010/storage` | URLs des fichiers uploadés |
| `MAIL_MAILER` | `log` | les mails vont dans `storage/logs/laravel.log` |
| `SANCTUM_STATEFUL_DOMAINS` | `localhost:3000` | domaines autorisés |

### `.env.local` (racine, copie de `.env.example`)

| Variable | Rôle |
|---|---|
| `AUTH_SECRET` | chiffre le cookie de session NextAuth (qui contient le jeton Sanctum) |
| `API_BASE_URL` | `http://127.0.0.1:8010/api/v1` |
| `API_TIMEOUT_MS` | délai maximal d'appel (défaut 10 000) |
| `DATABASE_URL` | **héritage uniquement** : sert à `scripts/export-legacy.mjs` |

Aucun secret réel n'est versionné : `.env` et `.env.local` sont ignorés par Git,
et les fichiers `.env.example` ne contiennent que des valeurs à remplacer.

## 4. Base de données

Le cluster de développement vit dans `.dev/pgdata` (ignoré par Git) sur le port
**5433**, pour ne pas entrer en conflit avec un PostgreSQL système.

```powershell
# Réinitialiser complètement (destructif — développement uniquement)
cd backend
php artisan migrate:fresh --force
php artisan db:seed --force
php artisan goul:import-legacy
```

Deux bases : `goulcommunity` (développement) et `goulcommunity_test` (tests, vidée
à chaque exécution).

## 5. Annuaire mondial (ROR)

Les 32 298 établissements proviennent du registre ouvert **ROR** (CC0). Le dump
n'est **pas** versionné (39 Mo) : il vit dans `.dev/ror/`.

```powershell
# 1. Télécharger le dump officiel (JSON + CSV) depuis Zenodo
#    https://zenodo.org/api/records/24378467/files/v2.16-2026-11-19-ror-data.zip/content
#    puis l'extraire dans .dev/ror/

# 2. Simuler (aucune écriture)
cd backend
php artisan goul:import-ror --dry-run

# 3. Importer (idempotent : rejouable sans doublon)
php artisan goul:import-ror

# Cibler un pays, ou rafraîchir les métadonnées déjà importées
php artisan goul:import-ror --country=TG
php artisan goul:import-ror --refresh
```

La commande détecte seule le CSV présent dans `.dev/ror/`. Les fiches existantes ne
sont jamais écrasées : elles sont reliées à leur entrée de registre.

> **Attribution** : données ROR sous CC0 ; localisations issues de GeoNames
> (CC BY 4.0). Cette mention doit rester visible dans l'application si l'annuaire
> est publié.

## 6. Drapeaux

Les drapeaux sont des **SVG** servis depuis `public/flags` (271 fichiers, 1,8 Mo),
issus du jeu [`flag-icons`](https://github.com/lipis/flag-icons) (licence MIT,
copiée dans `public/flags/LICENSE`). Ils remplacent les emojis 🇹🇬, que Windows
n'affiche pas (il montre les lettres « TG »).

Le composant `CountryFlag` ne rend une image que si le code existe, d'après la
liste `src/lib/flag-codes.ts` (générée à partir des fichiers présents) ; sinon il
affiche un globe.

Pour mettre à jour le jeu :

```powershell
cd .dev; mkdir flagpkg -Force; cd flagpkg
npm pack flag-icons
tar -xzf flag-icons-*.tgz
Copy-Item "package\flags\4x3\*.svg" "D:\startup\public\flags\" -Force
Copy-Item "package\LICENSE" "D:\startup\public\flags\LICENSE" -Force
# puis régénérer la liste des codes (voir scripts/gen-flag-codes.ps1)
```

## 7. Continents

La correspondance pays → continent provient de **GeoNames** (`countryInfo.txt`,
CC BY 4.0), la source utilisée par ROR pour localiser les établissements. Elle est
générée dans les deux langages pour rester identique :

```powershell
# 1. Télécharger la source (une fois)
#    https://download.geonames.org/export/dump/countryInfo.txt  →  .dev/geo/countryInfo.txt

# 2. Régénérer les deux fichiers
node scripts/gen-continents.mjs
#   → backend/app/Support/Continents.php
#   → src/lib/continents.ts
```

Le continent est stocké sur chaque établissement (`institutions.continent`) : le
filtre et les agrégations sont donc de simples requêtes indexées.

## 8. Rédiger un article de blog

Le blog est **éditorial** : il ne reprend pas les publications des établissements et
des clubs. Rédaction dans `/admin/blog` (menu « Blog » du back-office) :

1. **Nouvel article** ;
2. titre (le slug se génère automatiquement, puis reste modifiable), chapeau
   facultatif, contenu, catégorie, mots-clés ;
3. couverture : téléversement d'une image via `POST /uploads` (20 Mo max) ;
4. **Enregistrer le brouillon** ou **Publier**.

Un article publié apparaît immédiatement sur `/blog` et `/blog/{slug}`. « Repasser en
brouillon » le retire du blog sans le supprimer. Les articles sont stockés dans
`blog_articles`, séparément de `posts` (voir
[ARCHITECTURE](ARCHITECTURE.md#10-blog-éditorial)).

## 9. Importer une liste d'établissements (CSV)

Depuis le back-office (`/admin/etablissements`), bouton **« Importer un fichier »** :

1. **Télécharger le modèle CSV** (bouton dans la fenêtre) ;
2. remplir une ligne par établissement ;
3. cocher éventuellement « Mettre à jour les fiches déjà présentes » et/ou
   « Simulation » ;
4. importer : un rapport détaille créés / mis à jour / ignorés / erreurs (avec le
   numéro de ligne).

Colonnes reconnues (français ou anglais) : `name` (obligatoire), `acronym`,
`country` (ISO 2), `countryName`, `city`, `type`, `website`, `foundedYear`,
`description`, `longDescription`, `address`, `phone`, `email`.

Un fichier d'exemple complet est fourni : [`docs/exemples/etablissements-exemple.csv`](exemples/etablissements-exemple.csv)
(6 établissements réels, UTF-8 + BOM, séparateur `;`). Il est aussi téléchargeable
depuis la fenêtre d'import (`/exemples/etablissements-exemple.csv`). Validé en
simulation : 5 créations, 1 doublon ignoré, 0 erreur.

La **liste officielle togolaise 2025-2026** est également prête à l'emploi :
[`docs/exemples/etablissements-togo-2025-2026.csv`](exemples/etablissements-togo-2025-2026.csv)
(95 établissements : 4 publics, 91 privés), générée par
`scripts/gen-togo-institutions.py` à partir du PDF signé du ministère
(« Liste des établissements d'enseignement supérieur reconnus … 2025-2026 »).
Le PDF étant un scan sans couche texte, la liste a été relevée à la lecture des
pages ; aucun champ absent du document n'a été inventé (site web, téléphone,
e-mail et année de fondation restent vides).

Import réel constaté : **90 créés, 5 ignorés (déjà présents), 0 erreur** → le Togo
passe de 10 à 100 établissements. Deux cas méritent d'être connus :
« Institut Universitaire Global Wealth » (exclu volontairement : déjà présent sous
le nom ROR « Global Wealth University ») et « IRFODEL-CENTRE » (cité deux fois dans
la liste officielle, importé une seule fois).

Points de conception :

- **séparateur** `;` ou `,` détecté automatiquement ;
- **encodage** Windows-1252 converti en UTF-8, BOM retiré (exports Excel) ;
- **doublons** identifiés par (nom normalisé, pays) : ignorés par défaut, mis à
  jour uniquement sur demande, et **jamais vidés** (seuls les champs renseignés
  sont écrits) ;
- **sigles** : un doublon est aussi reconnu quand le libellé diffère mais que le sigle
  correspond (« Ecole Supérieure … (ESGIS) » ↔ « ESGIS Togo ») ;
- **doublons probables** : si le nom sans sa parenthèse finale correspond à une fiche
  existante du même pays (« Knowbridge University Institute » ↔ « … (Sokodé) »), la
  ligne est **signalée avec ses candidates et non créée**. La case « Importer quand
  même les fiches ressemblantes » (`force_similar`) lève ce garde-fou ;
- **lignes invalides** signalées individuellement, les lignes valides du même
  fichier sont importées ;
- **mode simulation** pour vérifier avant d'écrire ;
- les fiches importées sont créées en `UNVERIFIED` : la certification reste une
  décision de l'administrateur.

## 10. Comptes de démonstration

Créés à partir des données réelles migrées. Les mots de passe n'ont pas été
modifiés.

| Profil | E-mail | Mot de passe |
|---|---|---|
| Administrateur général | `admin@goulcommunity.tg` | `Admin2024!` |
| Responsable d'établissement | `recteur@univ-lome.tg` | `Univ2024!` |
| Président de club | `president.techclub@esgis.org` | `Club2024!` |
| Trésorier de club | `tresorier.robotique@univ-lome.tg` | `Tresor2024!` |
| Modérateur | `moderateur@goulcommunity.tg` | `Modo2024!` |
| Étudiant | `amadou@demo.tg` | `Student2024!` |
| Étudiante | `aicha@demo.tg` | `Student2024!` |
| Gestionnaire | `kofi@demo.tg` | `Manager2024!` |

Ces comptes existent parce qu'ils étaient déjà dans la base du prototype. Sur une
installation neuve, créez le premier administrateur avec :

```powershell
cd backend
php artisan goul:create-admin admin@exemple.tg
# le mot de passe est généré et affiché une seule fois
```

## 11. Composer et dépendances PHP

`vendor/` est présent et fonctionnel. Pour mettre à jour les dépendances sur une
machine connectée :

```powershell
cd backend
php composer.phar install
```

`composer.json` liste encore trois paquets non utilisés par l'application
(`laravel/reverb`, `darkaonline/l5-swagger`, `predis/predis`) : ils proviennent du
socle hors ligne. Ils sont inertes et peuvent être retirés lors d'une mise à jour
réseau.

## 12. Commandes courantes

```powershell
# Tests backend (58 tests)
cd backend; $env:PHPRC='D:\startup\.dev'; php artisan test

# Vérification de types du frontend
npx tsc --noEmit --incremental false

# Build de production
npm run build

# Tests de fumée (serveurs démarrés)
pwsh -File scripts/smoke-web.ps1
pwsh -File scripts/smoke-roles.ps1
```

## 13. Dépannage

| Symptôme | Cause / solution |
|---|---|
| `Failed to listen on 127.0.0.1:8010` avec `artisan serve` | `artisan serve` lance un sous-processus à tubes, refusé ici. Utilisez `scripts/dev-api.ps1` (serveur PHP intégré + `public/router.php`). |
| `The bootstrap/cache directory must be present and writable` | `is_writable()` de PHP renvoie faux en bac à sable. Lancez PHP hors bac à sable. |
| `This password does not use the Bcrypt algorithm` | `HASH_VERIFY=false` manquant, ou cache de configuration : `php artisan config:clear`. |
| `Le service est momentanément indisponible` (503) | L'API Laravel n'est pas démarrée : `scripts/dev-api.ps1`. |
| Redirection en boucle `/dashboard` ↔ `/auth/connexion` | Le jeton Sanctum n'est plus valide : reconnectez-vous. |
