# 🚀 GOULCOMMUNITY — Plateforme Web Universitaire V1

> ⚠️ **DOCUMENT HISTORIQUE — NE PLUS UTILISER COMME RÉFÉRENCE TECHNIQUE**
>
> Ce document décrit l'état du prototype **avant** la refonte. Plusieurs de ses
> affirmations se sont révélées inexactes lors de l'audit (notamment « PostgreSQL »
> alors que la base était SQLite, « Production Ready » alors qu'il n'existait aucun
> test, et « NextAuth » qui n'est plus le mécanisme d'authentification).
>
> Documentation à jour :
> [docs/AUDIT.md](docs/AUDIT.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) ·
> [docs/API.md](docs/API.md) · [docs/MIGRATION.md](docs/MIGRATION.md) ·
> [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) · [docs/TESTING.md](docs/TESTING.md)

> **Slogan :** « Connectés pour impacter »  
> **Lancement Initial :** Togo 🇹🇬 (Architecture extensible panafricaine)  
> **Version :** 1.0.0 (Production Ready)

---

## 📌 Sommaire
1. [Présentation & Vision du Projet](#1-présentation--vision-du-projet)
2. [Stack Technique Retenue](#2-stack-technique-retenue)
3. [Architecture & Schéma de Données (Prisma)](#3-architecture--schéma-de-données-prisma)
4. [Règles Métier Clés Implémentées](#4-règles-métier-clés-implémentées)
5. [Comptes de Démonstration (Seed)](#5-comptes-de-démonstration-seed)
6. [Plan des Routes & Interfaces Développées](#6-plan-des-routes--interfaces-développées)
7. [Guide de Démarrage & Commandes](#7-guide-de-démarrage--commandes)
8. [Scénarios de Test Validés](#8-scénarios-de-test-validés)
9. [Feuille de Route pour la V2 (Mobile & Cloud)](#9-feuille-de-route-pour-la-v2-mobile--cloud)

---

## 1. Présentation & Vision du Projet

**GOULCOMMUNITY** est une plateforme numérique souveraine et moderne destinée aux communautés universitaires d'Afrique, démarrant par le Togo. Elle connecte étudiants, lycéens, universités, grandes écoles et associations dans un écosystème d'information clair, vérifié et interactif.

### Problématiques résolues :
- **Dispersion de l'information :** Les étudiants peinent à trouver les annonces officielles, programmes et concours des universités.
- **Manque de visibilité des clubs :** Les associations étudiantes (tech, entrepreneuriat, sport, culture) sont cloisonnées.
- **Surcharge d'information :** Un abonnement à une école ne doit pas forcer l'étudiant à recevoir les actualités de tous les clubs. Chaque intérêt doit pouvoir être suivi séparément.
- **Suivi individuel de lecture :** Un étudiant doit savoir ce qu'il a déjà lu ou non, sans interférer avec les autres.

---

## 2. Stack Technique Retenue

| Composant | Technologie | Justification |
|---|---|---|
| **Framework Fullstack** | **Next.js 16 (App Router + Turbopack)** | Performance maximale, rendu hybride (SSR/SSG), API intégrée, prêt pour le mobile. |
| **Langage** | **TypeScript 5** | Typage strict de bout en bout (bases de données, formulaires, props). |
| **UI & Design System** | **Tailwind CSS v4 + CVA + Lucide Icons** | Design moderne, responsive (mobile-first), composants modulaires et légers. |
| **Base de Données & ORM** | **Prisma 6 + SQLite (Dev) / PostgreSQL (Prod)** | Type-safe, migrations automatisées, relations complexes modélisées avec précision. |
| **Authentification & Session** | **NextAuth.js v5 (Auth.js) + bcryptjs** | Sessions JWT sécurisées, hachage bcrypt (10-12 salt rounds), cookies sécurisés. |
| **Validation des données** | **Zod + React Hook Form** | Validation stricte côté client ET serveur (prévention des injections et données invalides). |
| **Toasts & Feedback** | **Sonner** | Notifications visuelles fluides et non intrusives. |

---

## 3. Architecture & Schéma de Données (Prisma)

Le schéma relationnel comprend **13 tables** gérant toute la logique métier :

- `User` : Comptes membres, étudiants, gestionnaires et administrateurs.
- `Institution` : Établissements d'enseignement supérieur (UL, ESGIS, IST-Togo, UK, ESAG-NDE...).
- `Club` : Clubs et associations rattachés ou indépendants.
- `Category` : Catégories pour écoles et clubs (Tech, Sport, Culture, Entrepreneuriat...).
- `Subscription` : Abonnements indépendants (`UNIQUE(userId, pageType, institutionId)` et `UNIQUE(userId, pageType, clubId)`).
- `Post` : Publications, actualités, annonces et communications officielles.
- `Notification` : Notifications personnalisées adressées aux abonnés.
- `ReadReceipt` : Suivi **individuel** de lecture (`UNIQUE(userId, postId)`).
- `Role` & `Permission` : Système RBAC hiérarchique.
- `UserPageRole` : Affectation de rôles délégués par page avec traçabilité (`invitedById`).
- `AuditLog` : Traçabilité des actions sensibles (certifications, révocations, blocages).
- `Report` : Signalements et modération de contenu.

---

## 4. Règles Métier Clés Implémentées

### A. Indépendance Stricte des Abonnements
- S'abonner à l'Université de Lomé ou à l'ESGIS **n'abonne PAS** automatiquement à leurs clubs.
- L'étudiant compose son propre fil d'actualité en s'abonnant spécifiquement aux clubs qui l'intéressent (ex: Club Informatique et Club Entrepreneuriat uniquement).

### B. Statut de Lecture Individuel
- Quand l'utilisateur A lit une publication, elle passe à l'état « lu » uniquement pour lui via la table `ReadReceipt`.
- L'utilisateur B conserve son statut « non lu » avec pastille orange et compteur dynamique tant qu'il ne l'a pas consultée.

### C. Contrôle d'Accès Basé sur les Rôles (RBAC)
- **Super Administrateur GOULCOMMUNITY :** Contrôle total, certification des pages, gestion des utilisateurs, journal d'audit.
- **Responsable Officiel :** Représente l'établissement vérifié, gère sa page et peut déléguer des accès.
- **Gestionnaire d'Établissement :** Publie des annonces et consulte les métriques dans son périmètre autorisé.
- **Gestionnaire de Club :** Administre son club uniquement ; **interdiction formelle** de modifier la page de l'université parente.
- **Aucune auto-élévation :** Un gestionnaire ne peut jamais s'octroyer lui-même des droits supplémentaires.

---

## 5. Comptes de Démonstration (Seed)

La base de données est initialisée avec des données togolaises réalistes et 4 profils de test :

| Profil | Email | Mot de passe | Rôle & Permissions |
|---|---|---|---|
| 👑 **Super Admin** | `admin@goulcommunity.tg` | `Admin2024!` | Administrateur Général GOULCOMMUNITY |
| 🎓 **Étudiant** | `amadou@demo.tg` | `Student2024!` | Abonné à l'ESGIS et à 2 clubs tech/business |
| 🎓 **Étudiante** | `aicha@demo.tg` | `Student2024!` | Abonnée à l'Université de Lomé et Robotique |
| 🏢 **Gestionnaire** | `kofi@demo.tg` | `Manager2024!` | Gestionnaire ESGIS & Responsable TechClub |

---

## 6. Plan des Routes & Interfaces Développées

### 🌐 Espace Public
- `/` : Page d'accueil avec slogan « Connectés pour impacter », baromètre universitaire du Togo, recherche hero, établissements en vedette et clubs populaires.
- `/etablissements` : Annuaire des universités avec recherche temps réel, filtres par ville (Lomé, Kara) et catégories.
- `/etablissements/[slug]` : Fiche détaillée de l'école (logo, certifications, coordonnées, formations, clubs associés et publications).
- `/clubs` : Annuaire des clubs et associations avec filtres thématiques (Tech, Entrepreneuriat, Sport, Culture).
- `/clubs/[slug]` : Fiche club avec affiliation universitaire, métriques et bouton d'abonnement immédiat.
- `/recherche` : Moteur de recherche unifié pour écoles et associations.

### 🔐 Authentification
- `/auth/inscription` : Inscription avec validation Zod (prénom, nom, pseudo, email, mot de passe complexe) et auto-connexion.
- `/auth/connexion` : Connexion sécurisée avec rappels des comptes de démonstration en un clic.

### 📱 Espace Membre (Dashboard)
- `/dashboard` : Tableau de bord personnel avec métriques d'abonnements, notifications en attente et aperçu du feed.
- `/dashboard/fil-actualite` : Fil d'actualité personnalisé affichant uniquement les publications des entités suivies, avec filtre « Non lus » et bouton « Tout marquer comme lu ».
- `/dashboard/abonnements` : Gestionnaire d'abonnements scindé (Écoles suivies vs Clubs suivis) avec désabonnement direct.
- `/dashboard/notifications` : Centre de notifications avec pastilles visuelles d'état non lu et accès direct aux publications.
- `/dashboard/parametres` : Modification du profil, bio, ville et mise à jour sécurisée du mot de passe.

### ⚙️ Espace Gestionnaires de Pages
- `/gestion/[pageType]/[slug]` : Vue d'ensemble pour le responsable (abonnés, statistiques).
- `/gestion/[pageType]/[slug]/publications` : Création de publications et d'annonces officielles avec option d'alerte instantanée des abonnés.
- `/gestion/[pageType]/[slug]/equipe` : Attribution de rôles par email et révocation d'accès dans le respect des droits délégués.

### 🛡️ Back-Office Administrateur Général
- `/admin` : Synthèse nationale, alertes d'établissements en attente de vérification, journal d'audit en direct.
- `/admin/etablissements` : Certification officielle des universités (Vérifié / Suspendu / Réactivé).
- `/admin/utilisateurs` : Gestion des statuts membres (Activation / Suspension / Promotion Super Admin).

---

## 7. Guide de Démarrage & Commandes

### Lancer la solution en local :
```powershell
# 1. Se placer dans le répertoire du projet
cd d:\startup

# 2. Lancer le serveur de développement
npm run dev
```

L'application est immédiatement accessible sur : **http://localhost:3000**

### Commandes utiles :
```powershell
# Réinitialiser et re-peupler la base de données :
npx prisma db push --force-reset
npx tsx prisma/seed.ts

# Lancer la version de production compilée :
npm run build
npm start
```

---

## 8. Scénarios de Test Validés

1. **Visiteur sans compte :**
   - Accède à `/`, explore `/etablissements` et consulte la fiche détaillée de l'Université de Lomé sans obligation de créer un compte.
2. **Création de compte étudiant :**
   - Inscription d'un nouvel utilisateur via `/auth/inscription` avec contrôle des doublons (email/pseudo) et connexion automatique.
3. **Abonnement indépendant :**
   - Connexion avec `amadou@demo.tg`. S'abonne à l'ESGIS et au Club Informatique. Le Club Football ESGIS ne lui envoie aucune notification.
4. **Publication et diffusion d'annonce :**
   - Connexion avec `kofi@demo.tg`, accès à `/gestion/institution/esgis-togo/publications`, création d'une annonce. Les abonnés de l'ESGIS reçoivent la notification instantanée.
5. **Lecture individuelle :**
   - Amadou consulte la publication : elle passe au statut « Lu » pour lui. Aïcha conserve son compteur non lu inchangé.
6. **Vérification administrative :**
   - Connexion avec `admin@goulcommunity.tg`, accès au back-office `/admin/etablissements` pour certifier une grande école avec inscription dans le journal d'audit.

---

## 9. Feuille de Route pour la V2 (Mobile & Cloud)

- **Application Mobile :** Intégration React Native / Flutter connectée directement aux mêmes API `/api/*` déjà construites.
- **Stockage Cloud :** Connexion AWS S3 ou Cloudinary pour les logos et pièces jointes des événements.
- **Canaux de Notifications :** Ajout de notifications push Web (PWA) et SMS pour les urgences universitaires.
- **Expansion Géographique :** Déploiement multi-pays (Bénin, Côte d'Ivoire, Sénégal, Burkina Faso).
