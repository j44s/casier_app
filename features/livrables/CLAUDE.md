@README.md

## Règles pour ce module

- Module sans page (ADR 0001) : pas de route ni de `can(...)` ici ; le droit du widget est le `service` de sa fiche.
- Un widget = un composant `ui/widgets/<nom>-widget.tsx` et sa fiche `ui/widgets/<nom>.widget.tsx` (`defineWidget`),
  puis `npm run widgets`. Nom et description : `widgets.<id>.name` et `widgets.<id>.description`.
- Textes dans `src/i18n/{fr,en}.json`, puis `npm run i18n`.
