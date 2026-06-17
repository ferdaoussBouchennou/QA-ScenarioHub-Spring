# QA-ScenarioHub (Spring + React)

Migration du projet Laravel **QA-ScenarioHub** vers une architecture **API Spring Boot** + **frontend React**, sans modifier le dépôt Laravel d'origine.

## Structure

```
QA-ScenarioHub-Spring/
├── backend/          # API Spring Boot (port 8086)
├── frontend/         # Interface React + Vite (port 5173)
└── README.md
```

## Prérequis

- Java 17+
- Maven
- Node.js 18+
- MySQL avec la base `qa_scenariohub`

## Backend

```bash
cd backend
mvn spring-boot:run
```

Configurer `backend/src/main/resources/application.properties` (MySQL, clé Gemini, etc.).

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Copier `.env.example` vers `.env` si besoin (`VITE_API_URL=http://localhost:8086`).

### Données de démo (identiques au Laravel)

Au **premier démarrage** sur une base vide, un seed automatique crée utilisateurs, projets, scénarios, campagnes, exécutions et bugs.

| Compte | Mot de passe |
|--------|----------------|
| `admin@test.com` | `password` |
| `manager1@test.com` | `password` |
| `testeur1@test.com` … `testeur5@test.com` | `password` |

Pour **réinitialiser** la base et relancer le seed :

```sql
DROP DATABASE IF EXISTS qa_scenariohub;
CREATE DATABASE qa_scenariohub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Puis redémarrer le backend (`mvn spring-boot:run`).

Le proxy Vite redirige `/api` vers le backend en développement.

## Comparaison avec Laravel (QA-ScenarioHub)

| Domaine | Laravel | Spring migré |
|--------|---------|--------------|
| Modèles / DB | ~15 tables, migrations | Flyway `V1__initial_schema.sql` |
| Auth | Session Breeze | JWT (`/api/auth`) |
| UI | **Blade** (85 vues), Tailwind, Alpine | **React** (nouveau) |
| API REST | Quasi vide (`sanctum /user`) | REST complète `/api/*` |
| Rôles | admin, manager, testeur_junior | ADMIN, MANAGER, TESTEUR_JUNIOR |

### Fonctionnalités backend migrées

- Auth (login, register, me)
- Projets, modules, scénarios, cas de test (étapes incluses dans le cas)
- Campagnes (start, assign, etc.)
- Exécutions, bugs, rapports PDF/Excel
- Chatbot Gemini
- Admin : liste utilisateurs, stats dashboard

### API complétée (équivalent Laravel)

| Endpoint | Description |
|----------|-------------|
| `GET/POST/PUT/DELETE /api/admin/users` | CRUD utilisateurs (admin) |
| `GET /api/admin/users/stats` | Stats utilisateurs |
| `PATCH /api/admin/users/{id}/status` | Activer/désactiver |
| `GET/PUT/DELETE /api/profile` | Profil, mise à jour, suppression compte |
| `PUT /api/profile/password` | Changer mot de passe |
| `POST /api/auth/forgot-password` | Demande reset (e-mail ou log) |
| `POST /api/auth/reset-password` | Réinitialiser avec jeton |
| `GET /api/manager/testers` | Liste testeurs (filtres) |
| `GET /api/manager/testers/{id}` | Détail + projets assignés |
| `POST /api/manager/testers/assign` | Assigner testeur → projet |
| `POST /api/manager/testers/unassign` | Retirer testeur |
| `POST /api/manager/testers/bulk-assign` | Assignation groupée |
| `POST /api/manager/testers/bulk-unassign` | Retrait groupé |

### Encore partiel

- Vérification e-mail
- Dashboards manager/testeur riches (graphiques, alertes temps réel)
- `TestStepController` dédié (étapes gérées via test case en Spring)
- Exports exécutions, duplicate test case, bulk scenario actions
- 85 écrans Blade → React : **base livrée** (accueil, auth, dashboards, users admin, chatbot) ; autres pages en placeholders

## Projet Laravel

Le projet original reste dans `Desktop/QA-ScenarioHub` — **ne pas le modifier** pour cette migration.
