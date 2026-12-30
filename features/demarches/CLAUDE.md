@README.md

## Règles pour cet écran

- Les portails sont des données de référence : ils vivent dans `domain/portals.ts` (pur, sans React).
- Nouvelle démarche courante : ajouter son identifiant à `tasks` du portail concerné et son texte à `tasks` de
  `src/i18n/fr.json` et `en.json` (puis `npm run i18n`) ; elle devient trouvable par la recherche.
- Liens externes toujours en `target="_blank"` + `rel="noopener noreferrer"`.
- Textes dans `src/i18n/` (ADR 0009), apostrophes typographiques (’) en français comme dans le reste de l'écran.
