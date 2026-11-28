# Back Office ODC Campus (Admin Console)

Console d'administration web moderne et professionnelle dédiée à la gestion des services applicatifs et de l'annuaire du **Campus Orange Digital Center (ODC)**.

Cette application permet aux administrateurs de piloter en temps réel les services affichés dans la **Super App Flutter**, d'enregistrer les membres (apprenants, encadrants) et de gérer les photographies du **Trombinoscope**.

---

## 🏛️ Architecture du Back Office

### Évolution : Du Single-Page Scroll à une Architecture à Onglets avec Sidebar

Initialement conçue comme une longue page unique défilable, l'interface a évolué vers une **architecture de tableau de bord SaaS moderne** articulée autour d'un menu latéral gauche (**Sidebar**) et d'un routeur d'état React (`activeTab`) :

```
┌─────────────────────────┬────────────────────────────────────────────────────────┐
│   SIDEBAR FIXE GAUCHE   │              VUE ACTIVE (SELON activeTab)              │
│                         │                                                        │
│  [ODC] ODC Campus       │  📊 TABLEAU DE BORD (dashboard)                        │
│                         │     - Cartes KPI : Membres, Services, Médias, Santé API │
│  📊 Tableau de bord     │     - Raccourcis rapides d'administration              │
│  ⚙️ Gestion des Services│                                                        │
│  👥 Trombinoscope       │  ⚙️ GESTION DES SERVICES (services)                    │
│                         │     - Formulaire d'ajout rapide (HTTPS automatique)    │
│  ─────────────────────  │     - Tableau interactif avec recherche temps réel     │
│  🟢 Serveur connecté    │     - Actions de Modification / Suppression (Modales)  │
│     (Port 3000)         │                                                        │
│                         │  👥 TROMBINOSCOPE & MEMBRES (trombinoscope)            │
│                         │     - Formulaire d'ajout de membre (<MemberForm />)     │
│                         │     - Zone Drag & Drop d'upload de photos              │
│                         │     - Galerie des URLs de médias hébergés              │
│                         │     - Annuaire visuel des membres (Grille de cartes)   │
└─────────────────────────┴────────────────────────────────────────────────────────┘
```

### Avantages de cette Refonte :
1. **Ergonomie Professionnelle** : Séparation nette des contextes métiers évitant la fatigue de défilement infini.
2. **Performance & Légèreté** : Bascule instantanée entre les vues sans rechargement de page (Single Page Application via `useState`), sans dépendance superflue à un routeur lourd.
3. **Visibilité Métier Instantanée** : La vue *Tableau de bord* synthétise en 4 cartes KPI l'état global du campus.

---

## 🚀 Fonctionnalités Clés

### 1. Module Trombinoscope & Gestion des Membres (`/members`)
* **Formulaire Dédié (`<MemberForm />`)** :
  * Saisie guidée : Prénom, Nom, Rôle (Select), Promo, Email professionnel/campus et URL d'avatar.
  * Validation automatique côté client et serveur via `class-validator`.
  * Gestion intelligente des erreurs : détection de l'erreur **HTTP 409 Conflict** si l'adresse email existe déjà dans MongoDB avec message explicite.
  * Envoi via `POST http://localhost:3000/members`.
* **Annuaire Visuel en Grille** :
  * Récupération automatique de la liste complète des membres via `GET http://localhost:3000/members`.
  * Cartes de membre avec avatar (ou initiales par défaut si photo absente), badges de rôle et de promo, lien email `mailto:`.
  * Filtre de recherche instantané par nom, rôle, promotion ou email.
* **Zone de Téléversement Drag & Drop (`/uploads`)** :
  * Dépôt direct de photos (JPG, PNG, WebP) avec aperçu immédiat et calcul du poids (Mo).
  * Upload `multipart/form-data` vers `POST http://localhost:3000/uploads`.
  * Bouton **« Copier l'URL »** en 1 clic pour coller directement le lien dans le champ avatar du formulaire de membre.

### 2. Gestion des Services Applicatifs (`/configurations/app.services`)
* **CRUD Complet** : Création, lecture filtrée, modification modale (`Échap` pour fermer) et suppression sécurisée.
* **Synchronisation Flutter** : Sauvegarde en temps réel dans MongoDB via `PATCH http://localhost:3000/configurations/app.services`.

### 3. Tableau de Bord & Indicateurs KPI
* Cartes KPI interactives :
  * 👥 **Membres Campus** : Nombre total d'apprenants et encadrants enregistrés.
  * ⚙️ **Services Actifs** : Nombre d'outils disponibles dans la Super App.
  * 📸 **Médias Hébergés** : Photographies stockées dans la galerie.
  * 🚀 **État API NestJS** : Contrôle de disponibilité en direct sur le port 3000.

---

## 🛠️ Stack Technique

* **Framework** : [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
* **Requêtes HTTP** : [Axios](https://axios-http.com/)
* **Styles** : CSS3 moderne natif (Thème sombre officiel ODC : fond `#121212`, surfaces `#1E1E1E`, accents `#FF7900`)
* **Backend Cible** : NestJS (`http://localhost:3000`)
  * Route Membres : `GET` / `POST http://localhost:3000/members`
  * Route Services : `GET` / `PATCH http://localhost:3000/configurations/app.services`
  * Route Uploads : `POST http://localhost:3000/uploads` (`multipart/form-data`)

---

## 📦 Installation et Démarrage

### 1. Installer les dépendances
```bash
cd odc_backoffice
npm install
```

### 2. Lancer en développement
```bash
npm run dev
```
Accessible sur `http://localhost:5173`.

### 3. Compiler pour la production
```bash
npm run build
```
