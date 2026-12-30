@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : `ui/` passe par `application/` ; règles d'export pures dans `domain/export.ts`.
- Ne jamais exporter de secret : `casier.trousseau.*` et `casier.2fa.*` restent exclus (`isExportable`) ; toute
  nouvelle clé secrète y est ajoutée, et les textes `readme.excluded` / `export.excluded` de `src/i18n/` mis à jour.
- La lecture du localStorage pour l'export ne se fait que dans `infrastructure/browser-data.ts`.
- Les documents passent par `@casier/documents/application/*`, jamais par son `infrastructure/`.
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
