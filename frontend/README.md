# QA-ScenarioHub — Frontend React

Interface complète branchée sur l'API Spring (`backend/`).

## Démarrage

```bash
npm install
npm run dev
```

http://localhost:5173 — le proxy Vite redirige `/api` vers `http://localhost:8080`.

## Pages implémentées

### Public
- Accueil (`/`)
- Connexion / Inscription
- Mot de passe oublié / Réinitialisation

### Commun (authentifié)
- Profil (`/profile`)
- Chatbot (`/chatbot`)

### Par rôle (`/admin`, `/manager`, `/testeur`)

| Section | Routes |
|---------|--------|
| Dashboard | `…/dashboard` |
| Projets | liste, détail, création, édition |
| Scénarios | liste (par projet), détail (+ cas de test), création, édition, validation/rejet |
| Campagnes | liste, détail (start/complete/cancel, export PDF/Excel), création, édition |
| Exécutions | liste, détail (+ signalement bug), nouvelle exécution |

### Admin uniquement
- Utilisateurs CRUD (`/admin/users`)

### Manager uniquement
- Gestion testeurs / assignation projets (`/manager/testers`)

## Structure

```
src/
  api/services.ts      # Appels API
  types/models.ts      # Types TypeScript
  components/ui/       # Composants réutilisables
  pages/shared/        # Pages métier partagées
  pages/admin|manager|testeur/  # Dashboards spécifiques
  routes/SharedRoutes.tsx
```
