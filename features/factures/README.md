# @casier/factures — Factures de vente

Module des ventes (sans page, ADR 0001) : factures de vente et avoirs de l'entreprise ouverte. Affiché par l'écran
Ventes, onglet « Factures » (`/ventes#factures`), et ses générateurs (`/ventes/facture`,
`/ventes/avoir`) : le facturier (`@casier/facturier`) avec les **conditions propres à la facture et à
l'avoir** (ADR 0014). À ne pas confondre avec la qualification des factures reçues (`@casier/documents`) ni avec leur
paiement (`@casier/banque`).

## Parcours

- **Liste** (`ui/invoices-tab.tsx`, `InvoicesTab`) : nombre et total TTC des résultats ; filtre par état **Tous /
  À encaisser (nombre) / Encaissée / Refusée**, bouton **Brouillon** à part ; recherche par client ou numéro,
  **Période** (`PeriodFilter`), **Montant** min / max (`AmountInput` dans un popover) ; tri par date ou montant ;
  colonnes Client, Facture (numéro, pastille « Avoir », « sur F-… » pour un avoir), Date, Montant TTC (négatif pour
  un avoir), État.
- **Sélection** : cases à cocher sur les factures à encaisser ; la barre de sélection donne le total et « Marquer
  comme encaissée ». Menu de ligne : reprendre le brouillon, envoyer, encaisser, refuser, **créer un avoir** (facture
  émise) ; supprimer un brouillon.
- **« Créer une facture »** (`newInvoiceHref`) ouvre le générateur de facture (`ui/invoice-editor.tsx`,
  `InvoiceEditor`). L'écran peut aussi l'ouvrir avec une `InvoiceSeed` (Ventes : « Facturer » sur un devis accepté).
- **« Créer un avoir »** demande d'abord la facture d'origine (`OriginInvoiceDialog`), puis ouvre le générateur
  d'avoir (`newCreditHref?facture=<id>`, `ui/credit-editor.tsx`, `CreditEditor`) : client et lignes repris.

### Conditions de la facture (`ui/invoice-conditions.tsx`)

- **Propriétés d'en-tête** : Échéance (comptant, à réception = J+7, sous X jours avec raccourcis 10 / 15 / 30 / 45 / 60,
  date choisie ; chaque mode est expliqué dans la liste ; date calculée affichée), Paiement (un seul moyen, en puces ;
  virement grisé, et jamais préchoisi, tant que l'émetteur n'a pas d'IBAN et de BIC), Déjà payé (acompte →
  « Restant à payer » ; payé en entier = facture encaissée à la génération).
- **Section Conditions** : blocs-formulaires repliés avec un résumé d'une ligne (`ConditionBlock` du facturier) ;
  ouverts, ils s'enregistrent par « Valider » seulement s'ils sont complets (adresse différente cochée, paiement en
  plusieurs fois avec son échéancier ; pénalités et mention facultatives), « Annuler » abandonne : Livraison (catégorie
  déduite des lignes, date, adresse différente détaillée), Échéancier (en une fois / plusieurs fois), Pénalités de
  retard (texte légal par défaut), Mention particulière (et RCP).
- **Préremplissages** au choix du client (`conditionsForCustomer`) : conditions de la dernière facture du client,
  sinon moyen et condition de règlement de sa fiche ; une note « Conditions reprises… » le signale.

### Conditions de l'avoir (`ui/credit-conditions.tsx`)

L'avoir reprend **toutes les conditions de la facture** (mêmes propriétés et mêmes blocs ; `CreditConditions` étend
`InvoiceConditions`), préremplies depuis la facture d'origine (moyen de paiement, livraison, pénalités). En plus :
facture d'origine (obligatoire, choix dans un popover) et motif en tête de l'en-tête, « Déjà remboursé » au lieu de
« Déjà payé », et deux blocs avant la mention : Règlement (remboursement ou déduction sur une prochaine facture) et
Précision du motif (obligatoire pour « Autre motif »). L'aperçu affiche « Net à rembourser ».

## Structure

```
src/
  domain/invoice.ts                Invoice, filterInvoices, countByStatus, signedCents, totalCents, markPaid
  domain/invoice-conditions.ts     InvoiceConditions, DUE_MODES, defaultInvoiceConditions, invoiceDueOn,
                                   depositCents, invoiceConditionIssues, conditionsForCustomer, InvoiceSeed
  domain/credit-conditions.ts      CreditConditions, CREDIT_REASONS, SETTLEMENTS, creditConditionIssues,
                                   creditFromInvoice
  infrastructure/
    invoices-repository.ts         invoicesOf(companyId) : Store par entreprise
    demo-data.ts                   dix factures et un avoir, datés par rapport au premier chargement
  application/use-invoices.ts      useInvoices : invoices, markSent, markPaid, markRefused, save, remove, restore
  ui/invoices-tab.tsx              liste (InvoicesTab)
  ui/invoice-editor.tsx            générateur de facture (InvoiceEditor)
  ui/invoice-conditions.tsx        propriétés, formulaire et aperçu des conditions de la facture
  ui/credit-editor.tsx             générateur d'avoir (CreditEditor)
  ui/credit-conditions.tsx         propriétés et blocs propres à l'avoir (le reste : invoice-conditions), aperçu
  ui/origin-invoice-picker.tsx     choix de la facture d'origine (liste, fenêtre)
  i18n/                            fr.json, en.json ; messages.ts généré
```

## Données et persistance

| Donnée                   | Clé localStorage                 | Portée         |
| ------------------------ | -------------------------------- | -------------- |
| Factures de l'entreprise | `casier.factures.v1.<companyId>` | par entreprise |

Montants TTC en centimes, toujours positifs ; un avoir (`kind: "credit"`) compte en négatif (`signedCents`).
Champs facultatifs : `dueOn` (échéance calculée), `content` (document de la facture,
`SalesDocument<InvoiceConditions>`), `creditContent` (document de l'avoir, `SalesDocument<CreditConditions>`),
`originInvoiceId` (facture d'un avoir). Les factures de démonstration n'ont pas de document : un avoir créé depuis
l'une d'elles reprend une ligne libre au montant HT (TTC / 1,2). La copie de travail du générateur est au facturier.

## Droits

Le filtre d'état de départ vient aussi de l'écran (`initialState` de `InvoicesTab`, ex. `pending` pour « À encaisser »).

`rights` vient de l'écran (Ventes : service `factures`) : `create` (créer une facture ou un avoir, reprendre un
brouillon ; sans lui le générateur est en lecture seule), `update` (envoyer, encaisser, refuser), `delete`
(supprimer un brouillon).

## Utilisé ailleurs

`features/ventes` : `InvoicesTab` (onglet), `InvoiceEditor` et `CreditEditor` (`src/new-document-page.tsx`), type
`InvoiceSeed`. Dépend de `@casier/tiers`, `@casier/articles` et `@casier/facturier`. Ne dépend pas des devis :
l'écran construit l'`InvoiceSeed` depuis le devis.

## Migration

Remplacer `infrastructure/invoices-repository.ts` par l'API ; l'encaissement pourra venir du rapprochement bancaire
(`@casier/banque`) plutôt que d'un clic. Les numéros (F-AAAA-NNN, AV-AAAA-NNN) doivent être attribués par le serveur
à la génération (aujourd'hui `nextNumber` côté navigateur).
