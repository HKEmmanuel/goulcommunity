# Journal des versions

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).
Le projet suit une numérotation `MAJEUR.MINEUR.CORRECTIF`.

## [Non publié]

### Ajouté

- **Barre de recherche générale sur l'annuaire** : même composant que l'accueil,
  placée sous le titre, qui cherche dans les établissements **en conservant les
  filtres actifs** (pays, ville, type, domaine, niveau) ; les filtres existants
  restent inchangés.
- **Annuaire mondial en production** : 30 911 établissements sur 223 pays et
  territoires, importés pays par pays (222 fichiers CSV, 0 erreur). L'archive des
  fichiers par pays est fournie : `docs/exemples/universites-par-pays.zip`.
- **Nouvelle charte graphique dérivée du logo** : indigo `#202A8D` en couleur
  principale, cuivre `#B45F2C` en accent, neutres légèrement bleutés. Les échelles
  Tailwind `blue` et `orange` sont redéfinies, donc toute l'interface adopte la
  charte sans réécriture des composants. Contrastes vérifiés : 11,8:1 (indigo sur
  blanc), 4,6:1 (cuivre sur blanc).
- **Logo officiel GOUL COMMUNITY** intégré (navbar, pied de page, favicon), décliné
  en 512 / 192 / 64 px.
- **Mode nuit** : bascule dans la barre de navigation, mémorisée dans le navigateur,
  appliquée avant le premier rendu (pas de flash blanc) et alignée sur la préférence
  système au premier passage.
- **Téléversement direct vers l'API** pour les fichiers volumineux (jeton court de
  15 min), afin de dépasser la limite de ~4,5 Mo du proxy serverless.
- **Interface mobile first** : filtres de l'annuaire et des clubs **repliables** sur
  petit écran (avec compteur de filtres actifs), modales qui s'ouvrent par le haut et
  défilent au lieu de déborder, champs à 16 px sur mobile (plus de zoom automatique
  iOS à la saisie), médias bornés à leur conteneur, marges verticales réduites.
- **Mise en ligne** : API sur Render (Docker, PostgreSQL 18) et client sur Vercel,
  amorçage automatique des données de référence et du premier administrateur.
- Intégration continue GitHub Actions : tests de l'API sur PostgreSQL 16, contrôle
  de types et compilation du client.
- Gabarit de pull request.

### Corrigé

- **Débordements mobiles** : le champ de recherche du héros dépassait l'écran
  (input sans `min-w-0`, bouton « Rechercher » trop large) et la barre de navigation
  était coupée à droite. Sur mobile : recherche du héros en icône seule, nom de marque
  masqué (logo conservé), raccourci de recherche retiré sous `md`, gouttières réduites.
- **Téléversement des images, vidéos et fichiers** : le formulaire envoyait le champ
  `files` alors que l'API attend `file`, d'où un refus systématique. Envoi fichier par
  fichier, messages d'erreur explicites (format, 20 Mo), et limites PHP relevées dans
  l'image Docker (`upload_max_filesize` par défaut à 2 Mo).
- Image Docker : chemin du Dockerfile, `libonig-dev` manquant pour `mbstring`,
  script de démarrage non copié dans l'image.
- Tables de cache absentes : toute requête passant par la limitation de débit
  échouait quand `CACHE_STORE=database`.
- Conflit de peer dependency `next-auth` / Next 16 qui faisait échouer
  `npm install` sur Vercel (résolu par `.npmrc`).
- Le détecteur de doublons probables signalait à tort deux établissements distincts
  partageant un nom de base (« … (ESPC) » et « … (ESPC-Kara) »).

## [1.1.0] — 2026-11-28

### Ajouté

- **Filtre par continent** sur l'annuaire et sur les clubs : il restreint à la fois
  les résultats et la liste des pays ; territoires inclus (Hong Kong, La Réunion…).
- **Drapeaux** des pays et territoires (SVG, 271 fichiers).
- **Sélecteur de ville avec recherche**, alimenté par les vraies villes et leurs
  effectifs ; les puces défilent horizontalement comme celles des pays.
- **Import CSV** des établissements : en-têtes français ou anglais, séparateur
  détecté, encodage Windows corrigé, rapport ligne par ligne, mode simulation,
  détection des doublons par nom **et par sigle**, avertissement sur les doublons
  probables (« Nom » vs « Nom (SIGLE) »).
- **Blog éditorial** (`/blog`) : articles rédigés dans `/admin/blog` — brouillon,
  publication, dépublication, catégorie, mots-clés, couverture — séparé des
  publications de pages.
- **Guide de déploiement**, guide d'arrivée d'un collaborateur, scripts
  `dev-setup.ps1` et `export-db.ps1`.
- Commande `goul:rotate-demo-passwords` pour renouveler les comptes de démonstration
  avant une ouverture au public.
- Liste officielle togolaise 2025-2026 (95 établissements) prête à importer.

### Corrigé

- Les cartes du back-office comptaient les lignes de la page courante au lieu de
  tout le catalogue.
- Les villes du sélecteur affichaient « 0 » et provenaient d'une liste mondiale au
  lieu du pays sélectionné.
- Le filtre continent confondait les codes de continent et de pays (« AF » =
  Afghanistan → « Pays d'Asie » pour l'Afrique).
- Sept fiches en double au Togo (import complémentaire) supprimées ; l'import
  signale désormais ce cas au lieu de le créer.
- La page d'accueil était figée au moment du build : elle est rendue à chaque
  requête et reste consultable si l'API est momentanément indisponible.
- Les mots de passe du cluster PostgreSQL local ne sont plus écrits dans le dépôt.

## [1.0.0] — 2026-11-28

### Ajouté

- Migration du prototype Next.js + SQLite vers **Laravel 12 + PostgreSQL + Sanctum**,
  avec un client Next.js 16 qui ne parle à la base qu'à travers l'API.
- Annuaire mondial importé depuis ROR : 32 388 établissements, 223 pays et
  territoires, recherche insensible aux accents, facettes et pagination côté serveur.
- Comptes, rôles, permissions, abonnements, notifications, fil d'actualité,
  gestion des pages (établissements et clubs), back-office d'administration.
- 107 tests automatisés, suites de fumée et de rôles.
