# @casier/achats — Achats

Écran `/achats` (espace entreprise, libellé « Achats ») : les factures fournisseurs de l'entreprise ouverte, plus le
widget « Achats » de l'accueil (montant restant à payer). Les fournisseurs sont gérés via `@casier/tiers` et
l'explorateur de documents (`/documents`).

## Structure

```
src/
  page.tsx                              affiche `PurchaseInvoicesTab`
  domain/purchase-invoice.ts            PurchaseInvoice, filtres, totaux, statuts
  infrastructure/
    purchase-invoices-repository.ts     Store local des factures fournisseurs
    demo-data.ts                        factures fournisseurs et montant à payer (démonstration)
  application/
    use-purchase-invoices.ts            usePurchaseInvoices
    use-purchases-to-pay.ts             usePurchasesToPay (widget accueil)
  ui/
    purchase-invoices-tab.tsx           liste des factures fournisseurs
    widgets/purchases-widget.tsx        carte montant (AmountCard de @casier/ui)
    widgets/purchases.widget.tsx        fiche du widget (service `achats`)
  i18n/                                 fr.json, en.json ; messages.ts généré
```

## Droits

Service `achats` (`packages/core/src/services.ts`, route `/achats` dans `packages/core/src/routes.ts`).

## Utilisé par

- `@casier/accueil` : widget `purchases` (registre généré par `npm run widgets`, ADR 0018).
- Route `app/src/app/(app)/achats/page.tsx` et entrée « Achats » de la barre latérale.

## Migration

Brancher `purchase-invoices-repository.ts` sur une vraie API (ou sur les factures fournisseurs qualifiées dans
`@casier/documents`).
