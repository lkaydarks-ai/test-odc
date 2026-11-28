# 🎓 ODC Campus - Prototype (POC)

Prototype fonctionnel de l'écosystème numérique **ODC Campus**, conçu pour valider l'architecture modulaire **Host & Guest (Server-Driven UI)** avant son intégration dans le monorepo de production.

---

## 📑 Sommaire

1. [🏗️ Architecture du Prototype](#-architecture-du-prototype)
2. [🔄 Circulation des Données & Pattern Host & Guest](#-circulation-des-données--pattern-host--guest)
3. [🚀 Comment Lancer le Projet (Commandes Exactes)](#-comment-lancer-le-projet-commandes-exactes)
4. [📡 Référentiel des Routes API (Backend NestJS)](#-référentiel-des-routes-api-backend-nestjs)
5. [📱 Adaptation Responsive & Cibles Multiplateformes](#-adaptation-responsive--cibles-multiplateformes)
6. [🛠️ Scripts de Validation & Builds](#-scripts-de-validation--builds)
7. [💡 Dépannage & Bonnes Pratiques](#-dépannage--bonnes-pratiques)

---

## 🏗️ Architecture du Prototype

L'écosystème est articulé autour de 4 briques logicielles autonomes et complémentaires :

```text
test-odc/
├── config-server/backend/         # 🟢 BACKEND : API NestJS 12 + MongoDB (Port 3000)
│   ├── src/auth/                  # Module d'authentification identity (JWT RS256 / JWKS / OIDC)
   - **Endpoint `/auth/me`** : Retourne les informations du jeton décodé (userId, email, roles, perms, etc.) lorsqu'il est appelé avec un JWT valide. Protégé par `JwtAuthGuard`.
   - **Guard `RequirePerm`** : Exemple d'utilisation `@UseGuards(RequirePerm('members:delete'))` pour restreindre l'accès à une route aux utilisateurs possédant la permission spécifiée.
│   ├── src/configurations/        # Module de configuration dynamique (Server-Driven UI)
│   ├── src/members/               # Module CRUD des membres (Annuaire du campus)
│   └── src/uploads/               # Téléversement et distribution des médias
│
├── odc_super_app/                 # 🔵 HOST : Application mobile & desktop Flutter (Portail)
│   ├── lib/main.dart              # Shell Host, layout responsive & carrousel dynamique
│   ├── lib/services_api.dart      # Couche réseau vers le Config Server
│   └── lib/webview_page.dart      # Lecteur WebView in-app (iOS/Android) & IFrame (Web)
│
├── odc_backoffice/                # 🟠 ADMIN : Console d'administration React 19 + Vite (Port 5173)
│   ├── src/App.jsx                # Tableau de bord à onglets & gestion des bannières
│   ├── src/MemberForm.jsx         # Formulaire d'enrôlement des membres avec validation
│   └── src/App.css                # Design System Dark ODC (#121212, #1E1E1E, #FF7900)
│
└── odc_guest_trombinoscope/       # 🟣 GUEST : Micro-frontend public React + Vite (Port 5174)
    ├── src/App.jsx                # Annuaire public des membres avec recherche temps réel
    └── src/App.css                # Interface sobre thème sombre sans emojis
```

### Rôle de Chaque Brique :
1. **`config-server/backend` (NestJS / MongoDB)** : Cœur central de l'écosystème. Il orchestre la persistance des données, la validation des DTOs (`class-validator`), la gestion des doublons (index unique sur `key` et `email`), et héberge physiquement les photos uploadées.
2. **`odc_super_app` (Flutter Host)** : L'application conteneur multiplateforme (iOS, Android, Web, Desktop). Elle interroge l'API au démarrage, génère dynamiquement l'interface (bannières distantes, raccourcis vers les services) et charge les micro-applications dans des WebViews intégrées sans rupture d'expérience.
3. **`odc_backoffice` (React Admin)** : Tableau de bord professionnel réservé aux encadrants. Permet de gérer la liste des services applicatifs (`app.services`), d'assigner des images à la bannière du carrousel Flutter (`app.banners`), d'uploader des photos et de gérer les membres (création, modification, suppression).
4. **`odc_guest_trombinoscope` (React Guest)** : Micro-application autonome destinée aux apprenants et visiteurs. Elle consomme `GET /members` et affiche un annuaire réactif (grille de 4 colonnes sur PC, 2 sur tablette, 1 sur mobile).

---

## 🔄 Circulation des Données & Pattern Host & Guest

Le schéma ci-dessous résume les interactions entre les 4 applications du prototype :

```
                        ┌─────────────────────────────────────────────────────────┐
                        │               Console Back Office Admin                 │
                        │               (odc_backoffice - :5173)                  │
                        └────────────────────────────┬────────────────────────────┘
                                                     │
               ① Téléversement photo                │ ② Configuration des services & bannières
                  POST /uploads                      │    PATCH /configurations/app.services
                  (multipart/form-data)              │    POST /configurations (app.banners)
                                                     ▼
                        ┌─────────────────────────────────────────────────────────┐
                        │               Serveur Backend Centralisé                │
                        │             (config-server/backend - :3000)             │
                        └─────────────────┬─────────────────────┬─────────────────┘
                                          │                     │
                  ③ Ingestion membres     │                     │ ④ Lecture configurations
                     POST /members        │                     │    GET /configurations/app.services
                     PATCH /members/:id   │                     │    GET /configurations/app.banners
                     DELETE /members/:id  │                     │
                                          ▼                     ▼
             ┌──────────────────────────────────────┐  ┌──────────────────────────────────────┐
             │       Guest App Trombinoscope        │  │          ODC Super App Host          │
             │   (odc_guest_trombinoscope - :5174)  │  │          (odc_super_app)             │
             └──────────────────┬───────────────────┘  └──────────────────┬───────────────────┘
                                │                                         │
                                │ ⑤ Lecture de l'annuaire                │ ⑥ Clic sur un service
                                │    GET /members                         │    Ouverture in-app WebView
                                └─────────────────────────────────────────┴───────────────────────►
```

---

## 🚀 Comment Lancer le Projet (Commandes Exactes)

Pour faire fonctionner l'ensemble du prototype, ouvrez **4 terminaux distincts** à la racine de `test-odc` :

### Prérequis Système
- **Node.js** (v18+) et **npm**
- **MongoDB Community** actif en local sur le port par défaut (`27017`) :
  ```bash
  brew services start mongodb-community
  ```
- **Flutter SDK** (v3.19+) configuré pour `odc_super_app`

---

### 1. Backend (NestJS)
Le serveur de configuration doit impérativement être démarré en premier.

```bash
cd config-server/backend
npm install
npm run start:dev
```
- **URL de l'API** : `http://localhost:3000`
- **Vérification rapide** : Ouvrez `http://localhost:3000/configurations` dans votre navigateur (renvoie `[]` ou les configurations existantes).

---

### 2. Back Office (React / Vite)
Console d'administration pour piloter les services, les bannières et le trombinoscope.

```bash
cd odc_backoffice
npm install
npm run dev
```
- **URL de la console** : `http://localhost:5173`
- **Vérification** : Le statut de l'API en bas de la Sidebar doit afficher un point vert « Connecté ».

---

### 3. Guest App Trombinoscope (React / Vite)
Application micro-frontend publique listant les membres du campus.

```bash
cd odc_guest_trombinoscope
npm install
npm run dev
```
- **URL de l'application** : `http://localhost:5174` (ou le port affiché par Vite si le 5173 est occupé).

---

### 4. Super App (Flutter Host)
Application hôte multiplateforme avec carrousel dynamique et lecteur WebView.

```bash
cd odc_super_app
flutter pub get

# Lancement au choix selon votre cible :
flutter run -d chrome    # Pour tester sur navigateur Web
flutter run -d iPhone    # Pour tester sur simulateur iOS
flutter run -d android   # Pour tester sur émulateur Android
flutter run -d macos     # Pour tester en application native macOS
```

---

## 📡 Référentiel des Routes API (Backend NestJS)

Le serveur écoute sur `http://localhost:3000` et expose les routes suivantes :

| Méthode | Route | Rôle & Usage | Payload / Paramètres | Code Succès |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/configurations` | Créer une configuration | `{ key, value, status? }` | `201 Created` |
| **GET** | `/configurations` | Lister toutes les configurations | Aucun | `200 OK` |
| **GET** | `/configurations/:key` | Récupérer une config par sa clé | `key` dans l'URL | `200 OK` |
| **PATCH** | `/configurations/:key` | Mettre à jour une configuration | `{ value, status? }` | `200 OK` |
| **DELETE** | `/configurations/:key` | Supprimer une configuration | `key` dans l'URL | `200 OK` |
| **POST** | `/members` | Ajouter un membre à l'annuaire | `{ firstName, lastName, email, role, promo, avatarUrl? }` | `201 Created` |
| **GET** | `/members` | Lister tous les membres (triés par nom) | Aucun | `200 OK` |
| **PATCH** | `/members/:id` | Modifier les infos d'un membre | Champs partiels à modifier | `200 OK` |
| **DELETE** | `/members/:id` | Supprimer un membre par son ID | `id` MongoDB dans l'URL | `200 OK` |
| **POST** | `/uploads` | Téléverser une photo | `multipart/form-data` (champ `file`) | `201 Created` |
| **GET** | `/uploads/:filename` | Télécharger une photo hébergée | Nom du fichier | `200 OK` |

### Clés de Configuration Réservées :
- **`app.services`** : Liste JSON des services affichés dans la grille Flutter (`{ services: [{ name, url }] }`).
- **`app.banners`** : Liste dynamique des URLs d'images pilotant le carrousel d'accueil Flutter (`{ images: ["http://..."] }`).
- **`app.user_avatar`** : URL personnalisée de la photo de l'apprenant connecté (`{ url: "http://..." }`).

---

## 📱 Adaptation Responsive & Cibles Multiplateformes

La Super App Flutter s'adapte automatiquement à tous les formats d'écran grâce à un **breakpoint réactif fixé à 800px** :

- **Sur Mobile (< 800px)** :
  - En-tête compact avec logo ODC et cloche de notification.
  - Carrousel d'images adaptatif avec ratio natif ~2.05 (aucun rognage des bannières 1456x720).
  - Grille de raccourcis à 4 colonnes pensée pour la manipulation au pouce.
  - Barre de navigation inférieure (`BottomNavigationBar`).
- **Sur Desktop / Web (>= 800px)** :
  - Menu latéral persistant (Sidebar de 250px) avec avatar apprenant et badge « En ligne ».
  - Bannière de bienvenue élargie avec indicateur de notifications actives.
  - Carrousel centré et grille étendue à 6 colonnes.
- **Résilience Réseau** :
  - Si le backend NestJS est momentanément éteint ou si une route renvoie 404, l'application Flutter bascule gracieusement sur ses visuels locaux par défaut (`assets/images/`) et ne produit **aucun écran blanc ni crash**.

---

## 🛠️ Scripts de Validation & Builds

Toutes les briques du projet disposent de scripts de build et de validation :

```bash
# Compiler le Backend NestJS :
cd config-server/backend && npm run build

# Compiler le Back Office React :
cd odc_backoffice && npm run build

# Compiler la Guest App Trombinoscope :
cd odc_guest_trombinoscope && npm run build

# Analyser le code de la Super App Flutter :
cd odc_super_app && flutter analyze
```

---

## 💡 Dépannage & Bonnes Pratiques

| Problème rencontré | Cause probable | Solution immédiate |
| :--- | :--- | :--- |
| `Connection refused` sur émulateur Android | L'émulateur Android considère `localhost` comme sa propre boucle locale. | Démarrer l'application avec :<br>`flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000` |
| Pastille rouge API dans le Back Office | Le backend NestJS n'est pas lancé ou MongoDB est inactif. | Lancer MongoDB (`brew services start mongodb-community`) puis `npm run start:dev` dans `config-server/backend`. |
| Port 5173 déjà utilisé | Deux instances Vite tournent simultanément. | Vite bascule automatiquement sur le port 5174 pour la Guest App sans conflit. |
| Erreur 409 sur l'email d'un membre | L'email est déjà enregistré dans MongoDB. | Utiliser une adresse email unique ou modifier le membre existant. |

---

## 🔐 Étape 2 : Migration du schéma Member

### Pourquoi ce changement ?
- Le champ `email` était utilisé comme identifiant unique ; maintenant on se base sur `identityId`, le claim `sub` fourni par le service **identity** via le JWT.
- Cela garantit que chaque utilisateur du système possède un seul compte synchronisé avec le service d’authentification.

### Différence entre les routes `/members`
- **GET /members** – publique, aucune authentification requise. Elle renvoie uniquement les membres actifs et est utilisée par la Guest App (trombinoscope).
- **POST /members**, **PATCH /members/:id**, **DELETE /members/:id** – protégées par `JwtAuthGuard`. L’utilisateur doit être connecté ; l’`identityId` est extrait du token (`req.user.userId`).

### Exemple d’appel `POST /members`
```bash
curl -X POST http://localhost:3000/members \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Alice",
    "lastName": "Dupont",
    "role": "Apprenant",
    "promo": "DevOps 2026",
    "avatarUrl": "https://example.com/avatar.png"
}'
```
Le serveur récupère `identityId` depuis le JWT et stocke le nouveau membre avec ce champ unique.

## 👥 Équipe & Gouvernance

Projet développé et maintenu dans le cadre du programme **Orange Digital Center (ODC) Campus**.  
Pour toute question d'architecture ou de gouvernance technique, référez-vous au document [SYNTHESE_LEAD_TECH.md](file:///Users/admin/test-odc/SYNTHESE_LEAD_TECH.md).
