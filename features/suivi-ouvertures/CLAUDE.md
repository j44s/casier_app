@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : les panneaux de `ui/` reçoivent les listes de `page.tsx`
  (`useOpenings()`), jamais de `infrastructure/demo-data.ts`.
- États et compteurs (`dossierStage`, `toReview`, `missing`, `canApprove`…) restent purs dans `domain/openings.ts`.
- Données de démo : garder la graine et la date de référence fixes (pas de `Date.now()` ni de `Math.random()`), sinon
  écart d'hydratation.
- Aucune persistance aujourd'hui : en ajouter une passe par un store de `infrastructure/` (`createLocalStore`).
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
