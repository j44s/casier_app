@README.md

## Règles pour cet écran

- Les actualités appartiennent à `@casier/actualites` : lire et modifier par `useNews()`
  (`@casier/actualites/application/use-news`), jamais par un store local à cet écran.
- La nomenclature NAF et toute règle de sélection ou de recherche restent pures dans `domain/naf.ts`.
- Identifiants d'activité : `S:<section>` ou `D:<division>` ; ne pas changer ce format (actualités déjà enregistrées).
- `SlidePanels` rend les pages masquées inertes : marquer `data-panel-focus` l'élément à focaliser à l'arrivée.
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
