@README.md

## Règles pour cet écran

- Les fournisseurs vivent exclusivement dans `@casier/tiers` (ADR 0019) : ne pas recréer de modèle fournisseur ici.
- Un widget = un composant `ui/widgets/<nom>-widget.tsx` et sa fiche `ui/widgets/<nom>.widget.tsx` (`defineWidget`),
  puis `npm run widgets`.
- Textes dans `src/i18n/{fr,en}.json`, puis `npm run i18n`.
