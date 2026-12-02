# Farha · فرحة — « Don volontaire SOS » (SOS Villages d'Enfants Tunisie)

> **Golden Rule :** Ce site remercie les donateurs ayant déjà effectué un don volontaire en caisse (« Don volontaire SOS ») dans une grande surface partenaire. Il ne collecte **aucun paiement**, **aucun don en ligne** et **aucune donnée personnelle**.

---

## 1. Aperçu des fonctionnalités

- **Bilingue FR / AR avec support RTL complet** : Français par défaut avec bouton de bascule instantané vers l'arabe (`dir="rtl"`).
- **Page 1 — Accueil & Connexion** : Affiche officielle de la campagne, message de bienvenue chaleureux et formulaire de connexion / création de compte (e-mail/mot de passe, Google/Gmail et Facebook) qui redirige directement vers la page de téléversement du ticket.
- **Page 2 — Lecture automatique du ticket (Gemini Vision côté serveur)** :
  - Accepte JPG, PNG, WebP et PDF, glisser-déposer et capture caméra mobile (`capture="environment"`).
  - Extraction JSON structurée du montant « Don volontaire » / « Don volontaire SOS » et du numéro de ticket via `@google/genai`, sans exposer la clé API dans le navigateur.
  - Prévention stricte des doublons via hachage SHA-256 (du numéro de ticket et du fichier) afin qu'un même ticket ne puisse pas être utilisé deux fois.
  - Montant verrouillé automatiquement côté serveur sur la lecture réelle du ticket.
- **Page 3 — Merci, choix de répartition & impact collectif (données de démonstration)** :
  - Notification pop-up de remerciement dès la lecture du ticket avec la phrase **« عيشك هكا خليت فرحة صغير تكمل »**.
  - Compteur animé du montant donné, 4 paliers émotionnels (1 DT, 2–4 DT, 5–9 DT, 10+ DT).
  - Répartition libre (sans paiement supplémentaire) entre 5 besoins scolaires : Stylos, Cahiers & livres, Sacs à dos, Vêtements & tablettes, et Bus scolaire (avec sa propre barre de progression).
  - Barre de progression collective et paliers débloqués clairement étiquetés **Données de démonstration / Demo data**.
- **Page « Opération 1 dinar »** : Parcours illustré de la caisse à l'école, informations issues de `sosve.tn` et explication transparente de l'OCR.

---

## 2. Variables d'environnement pour hébergement local

Créez un fichier `.env` à la racine à partir de `.env.example` :

```env
GEMINI_API_KEY="votre_cle_api_gemini"
APP_URL="http://localhost:3000"
PORT=3000
# Optionnel : identifiants OAuth pour Google / Facebook
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
FACEBOOK_APP_ID=""
FACEBOOK_APP_SECRET=""
```

- `GEMINI_API_KEY` : utilisée **uniquement côté serveur** dans `server/gemini.ts`. Jamais exposée au client.
- `PORT` : port d'écoute du serveur Express (par défaut `3000`).

---

## 3. Installation et lancement en local

Prérequis : **Node.js 20+** (recommandé : Node.js 22+).

```bash
npm install
cp .env.example .env
# Ajoutez votre GEMINI_API_KEY dans .env
npm run dev
```

L'application complète (frontend + API backend) est accessible localement sur :
`http://localhost:3000`

Pour compiler et lancer en mode production localement :

```bash
npm run build
NODE_ENV=production npm start
```
(Ou `NODE_ENV=production npx tsx server.ts` sur Node.js 20.)

---

## 4. Comment fonctionne la lecture du ticket ?

1. Le navigateur redimensionne les photos trop grandes puis envoie l'image ou le PDF vers `POST /api/receipt/analyze`.
2. Le serveur vérifie le type MIME et la taille (max 10 Mo), puis calcule le hash SHA-256 du fichier.
3. Si le fichier ou le numéro de ticket extrait a déjà été enregistré dans `data/store.json`, le serveur répond `409` (« Ce ticket a déjà été utilisé, merci ! »).
4. Sinon, Gemini extrait automatiquement le montant en DT et le numéro de ticket au format JSON strict, et délivre un jeton à usage unique lié au montant exact lu sur le ticket.

---

## 5. Déploiement en ligne (URL publique)

Parce que l'application combine un frontend React/Vite et un backend Express sécurisé (proxy Gemini + stockage `data/store.json`), l'option la plus simple pour obtenir une URL publique en 2 minutes est un hébergeur Node.js :

### Option A — Render / Railway (Recommandé pour Express full-stack)
1. Poussez ce dépôt sur GitHub.
2. Créez un nouveau **Web Service** connecté au dépôt.
3. **Build Command** : `npm install && npm run build`
4. **Start Command** : `NODE_ENV=production npx tsx server.ts` (ou `NODE_ENV=production npm start` sur Node 22+)
5. Ajoutez la variable d'environnement `GEMINI_API_KEY` dans les réglages du service.

### Option B — Vercel ou Netlify (avec fonctions serverless)
1. Déployez le build statique Vite (`npm run build` → dossier `dist/`).
2. Déplacez les routes `server/gemini.ts` et `server/store.ts` dans `/api/receipt/analyze.ts` et `/api/allocations.ts` (Vercel Functions) ou `netlify/functions/` (Netlify Functions), en remplaçant `data/store.json` par Vercel KV / Netlify Blobs / Firebase Firestore pour la persistance serverless.
3. Configurez `GEMINI_API_KEY` dans les variables d'environnement du projet.

### Option C — Firebase Hosting + Cloud Functions
1. `firebase init hosting functions`
2. Pointez `hosting.public` vers `dist` après `npm run build` et exposez les endpoints `/api/*` via Firebase Cloud Functions v2 (avec `GEMINI_API_KEY` en secret Firebase et Firestore à la place de `data/store.json`).

---

## 6. Confidentialité & Crédits

- **Confidentialité** : Seuls le montant du don, le hash SHA-256 du ticket et le choix anonyme de répartition sont conservés. Aucune image, aucun nom, aucun e-mail n'est stocké.
- **Technologies et ressources utilisées** : React 19, Vite, Tailwind CSS v4, Express, `@google/genai`, Lucide Icons, Motion, Google Fonts (`Cairo` & `Quicksand`). Le logo SOS affiché dans l'en-tête est un fichier SVG de remplacement facilement remplaçable dans `src/components/SosLogo.tsx`.
