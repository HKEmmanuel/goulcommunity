# Guide — créer les comptes externes (R2, FCM, Google)

Trois comptes à créer, 35 minutes au total. À la fin, vous me transmettez
quelques valeurs et je câble tout côté serveur.

> **Règle de sécurité** : ne m'envoyez jamais un mot de passe de compte.
> Seules les clés techniques listées ici sont nécessaires. Elles seront stockées
> dans les variables d'environnement de Render, **jamais dans le dépôt Git**.

---

## 1. Cloudflare R2 — stockage des images (10 min)

### Créer le compte

1. Ouvrez **https://dash.cloudflare.com/sign-up**
2. Inscrivez-vous (e-mail + mot de passe). Aucun nom de domaine n'est nécessaire.
3. Confirmez l'e-mail.

### Activer R2

1. Dans le menu de gauche : **R2 Object Storage**.
2. Cliquez **Enable R2** (ou *Purchase R2*).
3. Cloudflare demande une **carte bancaire** pour activer R2, même sur l'offre
   gratuite. Le forfait gratuit couvre 10 Go de stockage et 10 millions de
   lectures par mois — vous n'aurez rien à payer à votre échelle.

### Créer le bucket

1. **Create bucket**
2. Nom : `goulcommunity-media`
3. Emplacement : *Automatic*
4. Validez.

### Rendre les fichiers publics

Dans le bucket → onglet **Settings** :

- **Public access** → *R2.dev subdomain* → **Allow access**.
  Notez l'URL affichée, du type `https://pub-xxxxxxxx.r2.dev`.
- (Optionnel, plus tard) un domaine personnalisé `media.goulcommunity.com`
  donnera des URLs plus propres, mais ce n'est pas nécessaire au départ.

Puis, toujours dans **Settings** → **CORS policy** → *Add CORS policy* :

```json
[
  {
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```

Sans cela, le site web ne pourra pas afficher les images.

### Créer le jeton d'API

1. Retour dans **R2** → **Manage R2 API Tokens** (menu de droite)
2. **Create API token**
3. Nom : `goulcommunity-server`
4. Permissions : **Object Read & Write**
5. Portée : *Apply to specific buckets only* → `goulcommunity-media`
6. **Create API Token**

⚠️ Le **Secret Access Key** ne s'affiche **qu'une seule fois**. Copiez-le
immédiatement, sinon il faudra recréer le jeton.

### Ce que vous m'envoyez

Dans la page R2, l'**Account ID** est affiché en haut à droite de la vue
d'ensemble (ou dans l'URL du tableau de bord).

| Valeur | Où la trouver | Exemple |
|---|---|---|
| `R2_ACCOUNT_ID` | R2 → vue d'ensemble, à droite | `a1b2c3d4e5f6…` |
| `R2_ACCESS_KEY_ID` | jeton créé à l'étape précédente | `8f2c…` |
| `R2_SECRET_ACCESS_KEY` | idem, affiché une seule fois | `9d1e…` |
| `R2_BUCKET` | nom du bucket | `goulcommunity-media` |
| `R2_PUBLIC_URL` | URL publique du bucket | `https://pub-xxxx.r2.dev` |

---

## 2. Firebase / FCM — notifications push (15 min)

### Créer le projet

1. **https://console.firebase.google.com** → **Add project**
2. Nom : `goulcommunity` → continuez (Google Analytics : facultatif, vous
   pouvez le désactiver).

### Déclarer l'application Android

1. Sur la page du projet : icône **Android**
2. **Android package name** : `tg.goulcommunity.goulcommunity`
   (exactement, sinon les push n'arriveront jamais)
3. Surnom : `GOULCOMMUNITY`
4. **Register app** → téléchargez `google-services.json`
   → **ce fichier est pour votre développeur mobile**, pas pour moi.

### Générer la clé du serveur

1. Roue dentée → **Project settings**
2. Onglet **Service accounts**
3. **Generate new private key** → **Generate key**
4. Un fichier `.json` est téléchargé. Il contient une clé privée.

### Ce que vous m'envoyez

Le **contenu de ce fichier JSON** (je le stocke en variable d'environnement
chiffrée sur Render, jamais dans le dépôt).

Il ressemble à ceci — ne le partagez avec personne d'autre :

```json
{
  "type": "service_account",
  "project_id": "goulcommunity",
  "private_key": "-----BEGIN PRIVATE KEY-----\n…",
  "client_email": "firebase-adminsdk-…@goulcommunity.iam.gserviceaccount.com"
}
```

---

## 3. Google Cloud — connexion « Se connecter avec Google » (10 min)

### Créer le projet

1. **https://console.cloud.google.com**
2. En haut, sélectionnez le projet `goulcommunity` créé par Firebase
   (le même, c'est plus simple).

### Écran de consentement

1. **APIs & Services** → **OAuth consent screen**
2. Type : **External** → **Create**
3. Nom de l'application : `GOULCOMMUNITY`
4. E-mail d'assistance : `mgoultg@gmail.com`
5. Logo : facultatif
6. **Scopes** : ajoutez `email` et `profile` (non sensibles)
7. **Test users** : ajoutez votre adresse Gmail tant que l'application est en
   mode *Testing* (sinon la connexion est refusée).

### Créer l'identifiant OAuth

1. **APIs & Services** → **Credentials** → **Create credentials**
2. **OAuth client ID**
3. Type d'application : **Web application**
4. Nom : `GOULCOMMUNITY Web`
5. **Authorized JavaScript origins** :
   - `https://goulcommunity.vercel.app`
   - `http://localhost:3000`
6. **Authorized redirect URIs** : aucune nécessaire pour ce flux.
7. **Create**

### Ce que vous m'envoyez

| Valeur | Où | Exemple |
|---|---|---|
| `GOOGLE_CLIENT_ID` | la fiche de l'identifiant créé | `123456789-abc.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | même fiche | `GOCSPX-…` |

Le **Client ID** est aussi celui que votre développeur mobile doit utiliser
comme `serverClientId` côté Flutter.

---

## 4. Play Console — empreinte de signature (2 min, plus tard)

Nécessaire uniquement quand l'application sera publiée.

1. **Play Console** → votre application → **Setup** → **App integrity**
2. Section **App signing key certificate**
3. Copiez l'empreinte **SHA-256** (format `AB:CD:EF:…`, 32 octets)

Je la place dans `public/.well-known/assetlinks.json` à la place du
placeholder, et les liens `goulcommunity.vercel.app/clubs/…` ouvriront l'app.

---

## Récapitulatif — ce qu'il faut me transmettre

| # | Valeur | Bloc |
|---|---|---|
| 1 | `R2_ACCOUNT_ID` | stockage |
| 2 | `R2_ACCESS_KEY_ID` | stockage |
| 3 | `R2_SECRET_ACCESS_KEY` | stockage |
| 4 | `R2_BUCKET` | stockage |
| 5 | `R2_PUBLIC_URL` | stockage |
| 6 | Contenu du JSON Firebase (service account) | push |
| 7 | `GOOGLE_CLIENT_ID` | connexion Google |
| 8 | `GOOGLE_CLIENT_SECRET` | connexion Google |
| 9 | SHA-256 Play Store | liens profonds (plus tard) |

Vous pouvez m'envoyer les blocs **séparément**, dans l'ordre que vous voulez :
chaque bloc est indépendant. Dès qu'un bloc arrive, je le branche et je le
teste immédiatement.
