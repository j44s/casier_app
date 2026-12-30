@README.md

## Règles pour ce module

- Module sans page (ADR 0001) : jamais de `can(...)` ici, les droits arrivent en `rights`.
- Montants positifs en centimes ; le signe d'un avoir se calcule (`signedCents`).
- Conditions de la facture et de l'avoir ici, jamais dans le facturier (ADR 0014) ; le reste du générateur est
  commun : le modifier dans `@casier/facturier`. Pas de dépendance aux devis (`InvoiceSeed`).
- Ne pas changer la clé `casier.factures.v1` ni la forme d'`Invoice` sans migration (`parse`).
- Textes dans `src/i18n/{fr,en}.json`, puis `npm run i18n` ; les composants gardent `import type {} from "../i18n/messages"`.
