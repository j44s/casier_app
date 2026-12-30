@README.md

## Règles pour ce module

- Module sans page (ADR 0001 et 0019) : jamais de `can(...)` dans `ui/` ; les droits arrivent en `rights`.
- `domain/tier.ts` est importé par le navigateur **et** par `server/storage.ts` : il doit rester pur.
- `ui/` passe uniquement par les hooks TanStack Query de `application/use-tiers.ts`, jamais par `tiersApi`.
- Après une mutation, mettre à jour ou invalider `tiersKey(companyId)`.
- Textes dans `src/i18n/{fr,en}.json`, puis `npm run i18n` ; les composants gardent `import type {} from "../i18n/messages"`.
