@README.md

## Règles pour cet écran

- `ui/` passe par `useDashboard()` (`application/use-dashboard.ts`) ; les autres écrans s'importent par leurs
  `application/*`, `domain/*` ou `ui/*`, jamais par leur `infrastructure/`.
- Un bloc lié à un service s'affiche seulement si `useServices().can(<service>)`.
- Chiffre fixe : l'ajouter à `infrastructure/demo-data.ts`, pas en dur dans `ui/`.
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
