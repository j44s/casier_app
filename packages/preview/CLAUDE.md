@README.md

## Règles

- Ne jamais importer un écran (`@casier/<écran>`) : le viewer reçoit un `PreviewFile` et des emplacements (`side`,
  `headerActions`, `toolbarActions`, `takeover`). Ce qui dépend d'une API, d'un droit ou d'un `Item` reste dans
  l'écran (ex. `features/documents/src/ui/viewer/`).
- `domain/` reste pur : `split.ts` et `file.ts` sont aussi importés par le serveur des documents.
- Un nouveau texte va dans `src/i18n/fr.json` et `en.json`, puis `npm run i18n`.
- Changer une prop de `PreviewViewer` ou de `SplitView` : mettre à jour `features/documents/src/ui/viewer/document-viewer.tsx`.
- Vérifier : `npm run typecheck` (inclut `arch:check`), puis une capture du viewer et de la découpe (`/capture-ecran`).
