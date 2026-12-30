@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : `ui/` passe par `application/use-assistance-settings.ts`, jamais par
  `infrastructure/`.
- Nouveau champ de paramètre : l'ajouter à `AssistanceTarget` **et** à chaque environnement de `DEFAULT_ASSISTANCE`
  (`withDefaults` complète les paramètres déjà enregistrés).
- Les fenêtres sont importées par le shell (`app/.../user-menu.tsx`) : garder les chemins
  `ui/assistance-dialog` et `ui/support-dialog` et leurs props `{ open, onOpenChange }`.
- Tout envoi passe par `sendToAssistance` (simulé dans `infrastructure/`) : pas de délai simulé dans `ui/`.
- Textes en français, apostrophes typographiques (’).
