@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : `ui/` passe par `application/` ; les règles de tri vivent dans
  `domain/settings.ts` et restent pures (pas de React, pas de localStorage).
- Toute nouvelle donnée persistée passe par un store de `infrastructure/email-repository.ts`
  (`createLocalStore` de `@casier/core/store`), jamais par `localStorage` en direct.
- Nouvelle règle de tri ou nouveau réglage : l'ajouter à `EmailSettings` **et** à `DEFAULT_SETTINGS` (le `parse` du
  store complète les réglages déjà enregistrés).
- Textes dans `src/i18n/` (fr + en, ADR 0009) ; en français, « e-mail » avec trait d’union.
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
