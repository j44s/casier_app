@README.md

## Règles pour cet écran

- Paquet sans page : seulement `ui/`, importé par `ui/*` (`./ui/*` dans `package.json`).
- Une étape ne doit jamais bloquer la transition : les erreurs de `run` sont ignorées, garder ce comportement.
- Ne pas lire le profil après `signOut` : passer les valeurs utiles en props à l'ouverture.
- Textes dans `src/i18n/` (ADR 0009), lus avec `useFrozenTranslation` dans les écrans de transition ; les noms
  d'écran suivent la navigation (« Fichiers », pas « Mes documents »).
