@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : `ui/` et `page.tsx` passent par `application/use-company-settings.ts` ; les
  contrôles de saisie restent des fonctions pures de `domain/validation.ts`.
- Ne pas changer la clé `casier.entreprise.<companyId>` ni la forme de `CompanySettings` sans migrer les données
  déjà enregistrées (le store n'a pas de `parse` qui complète les champs manquants).
- Nouveau champ de la fiche : l'ajouter à `CompanyInfo`, à `seedSettings` (`infrastructure/demo-data.ts`) et, s'il
  est obligatoire, à `missingFields`.
- Les briques de `ui/parts.tsx` et de `@casier/ui/custom` (panneau et champs, `SectionCard`, `CopyButton`,
  `SwitchField`, `Segmented`…) sont communes aux quatre onglets : les réutiliser plutôt que d'en recréer.
- Textes dans `src/i18n/fr.json` et `en.json` (jamais en dur ; `npm run i18n` ensuite), apostrophes typographiques (’)
  en français.
