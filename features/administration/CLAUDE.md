@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : les panneaux de `ui/` reçoivent les listes de `page.tsx`
  (`useAdministration()`), jamais de `infrastructure/demo-data.ts`.
- Droits d'accès : toujours enregistrer `normalizeAccess(...)` (`domain/access.ts`) avec `setGrants`, pour ne garder
  que les écarts au rôle.
- Ne pas changer les identifiants des comptes de démonstration (`@casier/core/demo-accounts`) : les droits
  enregistrés (`casier.access`) y sont rattachés.
- Données de démo : graines fixes, pas de `Date.now()` ni de `Math.random()` (écart d'hydratation).
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
