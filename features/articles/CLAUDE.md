@README.md

## Règles pour cet écran

- Les droits du service `articles` se lisent uniquement dans `src/page.tsx` et se passent en `rights` ; `ArticlesTab` et `ArticleSheet` n'appellent jamais `can(...)` (ils restent réutilisables).
- Montants en centimes dans les données, écriture canonique dans les formulaires (`@casier/core/amount`).
- Ne pas changer la clé `casier.articles.v1` ni la forme d'`Article` sans migration (`parse`).
- Textes dans `src/i18n/{fr,en}.json`, puis `npm run i18n` ; les composants gardent `import type {} from "../i18n/messages"`.
