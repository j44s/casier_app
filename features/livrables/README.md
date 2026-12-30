# @casier/livrables — Livrables

Module sans page : les documents produits par le cabinet (bilans, déclarations…) que l'entreprise doit valider. Pour l'instant, seulement le widget de l'accueil « Livrables à valider » (chiffre de démonstration).

## Structure

```
src/
  infrastructure/demo-data.ts                      nombre de livrables à valider (démonstration)
  application/use-deliverables-to-validate.ts
  ui/widgets/deliverables-to-validate-widget.tsx   carte compteur
  ui/widgets/deliverables-to-validate.widget.tsx   fiche du widget (service livrables)
```

## Utilisé par

- `@casier/accueil` : par le registre des widgets (ADR 0018), généré par `npm run widgets`.
