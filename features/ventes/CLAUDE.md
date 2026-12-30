@README.md

## Règles pour cet écran

- Pas de logique ici : une règle de devis, de facture ou de client va dans son module.
- Les droits se lisent ici, un service par onglet (`useSalesRights("devis" | "factures" | "ventes")`),
  et se passent en `rights` ; un module n'appelle jamais `can`. Un onglet sans son service n'est pas affiché.
- Ordre de `TABS` = ordre des enfants de `TabSlider`.
- Vérifier : `npm run typecheck`, puis une capture de `/ventes` et `#factures`.
