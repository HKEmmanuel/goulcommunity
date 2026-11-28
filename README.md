# GOULCOMMUNITY

Plateforme numérique des communautés universitaires — Togo, puis Afrique de l'Ouest.
« Connectés pour impacter ».

Ce dépôt contient désormais **deux applications** qui communiquent par une API REST :

| Dossier | Rôle | Technologie |
|---|---|---|
| `backend/` | API, règles métier, données, permissions, notifications | Laravel 12 · PostgreSQL · Sanctum |
| `src/`, `public/` | Client web (rendu, navigation, formulaires) | Next.js 16 · React 19 · TypeScript · Tailwind v4 |

Le client web **ne lit ni n'écrit jamais la base** : toutes les décisions
(abonnements, permissions, ciblage des notifications) sont prises par l'API, ce qui
permettra à une application Flutter de réutiliser exactement les mêmes points
d'entrée.

## Annuaire mondial

L'annuaire couvre **32 298 établissements d'enseignement supérieur dans 223 pays**,
issus du registre ouvert [ROR](https://ror.org) (Research Organization Registry,
données **CC0**, localisations GeoNames **CC BY 4.0**). Les six fiches du prototype
togolais sont conservées telles quelles et reliées à leur entrée de registre.

Recherche insensible aux accents, filtres par continent / pays / ville / type /
domaine / niveau et pagination sont exécutés côté serveur : le navigateur ne
télécharge jamais les 32 000 lignes.

**Togo** : les 100 établissements du pays sont en base, dont les 95 de la liste
officielle du ministère de l'Enseignement supérieur pour 2025-2026 (import CSV,
voir [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#8-importer-une-liste-détablissements-csv)).

**Blog éditorial** (`/blog`) : articles rédigés depuis `/admin/blog` (titre, contenu,
catégorie, mots-clés, couverture), publiés ou gardés en brouillon. Le blog est
**distinct** des publications des établissements et des clubs : celles-ci restent sur
leurs pages et dans le fil de leurs abonnés. Un article publié apparaît immédiatement ;
un brouillon reste invisible.

## Démarrage rapide

```powershell
pwsh -File scripts/dev-db.ps1     # PostgreSQL local (port 5433)
pwsh -File scripts/dev-api.ps1    # API Laravel  (127.0.0.1:8010)
pwsh -File scripts/dev-web.ps1    # Web Next.js  (localhost:3000)
```

Comptes de démonstration (données réelles du prototype, conservées) :

| Profil | E-mail | Mot de passe |
|---|---|---|
| Administrateur général | `admin@goulcommunity.tg` | `Admin2024!` |
| Responsable d'établissement | `recteur@univ-lome.tg` | `Univ2024!` |
| Président de club | `president.techclub@esgis.org` | `Club2024!` |
| Étudiant | `amadou@demo.tg` | `Student2024!` |

> Ces comptes n'existent que dans la base de **développement de référence**. Sur un
> dépôt fraîchement cloné, la base est vide : créez votre administrateur avec
> `php artisan goul:create-admin vous@example.com` (mot de passe affiché une fois).

Détails, variables d'environnement et dépannage : [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
Nouveau sur le projet ? Suivez [docs/ONBOARDING.md](docs/ONBOARDING.md).

## Documentation

| Document | Contenu |
|---|---|
| [docs/AUDIT.md](docs/AUDIT.md) | état initial, failles, fonctionnalités cassées, dettes |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | architecture cible, flux d'authentification, autorisations |
| [docs/API.md](docs/API.md) | référence complète des endpoints |
| [docs/MIGRATION.md](docs/MIGRATION.md) | migration SQLite → PostgreSQL, NextAuth → Sanctum |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | lancement, configuration, dépannage |
| [docs/ONBOARDING.md](docs/ONBOARDING.md) | rejoindre le projet : clone, installation, premier lancement |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | mise en production : API, client, base, contrôles |
| [docs/PRODUCTION-RENDER-VERCEL.md](docs/PRODUCTION-RENDER-VERCEL.md) | mise en ligne rapide : Render (API + PostgreSQL) et Vercel (client) |
| [docs/TESTING.md](docs/TESTING.md) | tests automatisés, tests de fumée, résultats |

## Règles métier garanties par le serveur

- **Abonnements indépendants** : suivre un établissement ne suit aucun de ses clubs,
  et inversement. Unicité garantie par des index PostgreSQL partiels, pas seulement
  par du code applicatif.
- **Notifications ciblées** : une publication ne notifie que les abonnés de sa propre
  page. L'auteur n'est pas notifié.
- **Lecture individuelle** : chaque utilisateur a son propre état de lecture
  (`read_receipts`), sans effet sur les autres.
- **Pas d'auto-élévation** : on ne peut attribuer qu'un rôle dont les permissions
  sont un sous-ensemble des siennes ; modifier ses propres droits est refusé ; le
  dernier responsable d'une page ne peut être retiré.
- **Autorisations réelles** : chaque contrôle est fait côté Laravel. L'interface ne
  fait que refléter les décisions du serveur.

## État du projet

**Fonctionnel et testé** : vitrine, annuaires, recherche, fiches publiques,
inscription/connexion/profil, abonnements, fil personnalisé, publications,
notifications internes, rôles et délégation, tableau de bord des responsables,
back-office d'administration.

**Reste à développer** : réinitialisation de mot de passe par e-mail, notifications
push (FCM), messagerie privée, application Flutter, pagination/infinite scroll des
annuaires, tiroir de navigation mobile.

**Héritage conservé** : `prisma/` et `scripts/export-legacy.mjs` servent uniquement à
l'export initial des données. L'application ne dépend plus de Prisma.
