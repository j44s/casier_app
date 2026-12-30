@README.md

## Règles pour ce module

- Module sans page (ADR 0001) : jamais de `can(...)` ici, les droits arrivent en `rights`.
- Conditions du devis ici (`quote-conditions`), jamais dans le facturier (ADR 0014) ; le reste du générateur est
  commun : le modifier dans `@casier/facturier`.
- La date du jour entre dans le domaine en paramètre (`today`) ; « expiré » se calcule, ne s'enregistre pas.
- Ne pas changer la clé `casier.devis.v1` ni la forme de `Quote` sans migration (`parse`).
- Textes dans `src/i18n/{fr,en}.json`, puis `npm run i18n` ; les composants gardent `import type {} from "../i18n/messages"`.
