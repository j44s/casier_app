# @casier/ventes — Ventes

Écran `/ventes` (espace entreprise, libellé « Ventes ») : les ventes de l'entreprise ouverte en deux onglets. **Cet
écran n'a ni domaine ni données** : il assemble des modules, chacun dans son paquet (ADR 0001).

| Onglet   | Adresse     | Module             | Composant                             |
| -------- | ----------- | ------------------ | ------------------------------------- |
| Devis    | `/ventes`   | `@casier/devis`    | `QuotesTab` (`ui/quotes-tab.tsx`)     |
| Factures | `#factures` | `@casier/factures` | `InvoicesTab` (`ui/invoices-tab.tsx`) |

Les **générateurs** (facturier, ADR 0014) ont leurs routes sous `/ventes/<type>` :

| Adresse           | Module             | Composant                             |
| ----------------- | ------------------ | ------------------------------------- |
| `/ventes/devis`   | `@casier/devis`    | `QuoteEditor` (`ui/quote-editor`)     |
| `/ventes/facture` | `@casier/factures` | `InvoiceEditor` (`ui/invoice-editor`) |
| `/ventes/avoir`   | `@casier/factures` | `CreditEditor` (`ui/credit-editor`)   |

Paramètres (lus après l'hydratation, sans `useSearchParams` : la page reste statique) : `?id=<brouillon>` rouvre un
brouillon ; `?devis=<id>` ouvre une facture préremplie depuis un devis (l'écran construit l'`InvoiceSeed` : client,
lignes, remise, moyens de paiement, catégorie) ; `?facture=<id>` ouvre un avoir sur cette facture. Après génération
ou enregistrement du brouillon, retour à `/ventes` (devis) ou `/ventes#factures` (facture, avoir).

## Structure

```
src/
  page.tsx                          onglets (StickyTabBar + TabSlider), droits passés aux modules
  new-document-page.tsx             générateur d'un document (propriété `kind`), droits et adresses de retour
  routes.ts                         SALES_ROUTES : adresses passées aux modules (createHref, backHref)
  application/use-sales-rights.ts   useSalesRights(service) : droits d'un service de l'écran (Rights)
  i18n/                             fr.json, en.json (titre, onglets) ; messages.ts généré
```

## Droits

Un service par onglet (`packages/core/src/services.ts`) : l'onglet n'est visible qu'avec son service, et ses droits
(`read`, `create`, `update`, `delete`) sont lus ici par `useSalesRights(service)` puis passés au module en `rights`
(type `Rights` de `@casier/core/services`).

| Onglet   | Service    | Générateurs                        |
| -------- | ---------- | ---------------------------------- |
| Devis    | `devis`    | `/ventes/devis`                    |
| Factures | `factures` | `/ventes/facture`, `/ventes/avoir` |

L'adresse peut choisir le filtre d'état des factures : `/ventes?etat=a-encaisser#factures` (aussi `payees`,
`refusees` ; `INVOICE_STATES` de `routes.ts`), lien du widget « Factures à approuver » de l'accueil.

Le service `ventes` ouvre l'écran (route dans `routes.ts`) et porte les clients. L'onglet ouvert d'emblée est le
premier visible ; un générateur sans le droit de lecture de son service renvoie à `/ventes`. Les modules ne
connaissent pas les services : un autre écran pourrait les afficher avec ses propres droits. Par défaut : adhérent
et collaborateur ; pas l'invité.

## Utilisé ailleurs

Rien. Les routes `app/src/app/(app)/ventes/page.tsx` et `…/ventes/{devis,facture,avoir}/page.tsx`, et l'entrée
« Ventes » de la barre latérale (`app/src/components/shell/app-sidebar.tsx`) y mènent.

## Migration

Rien à faire ici : chaque module se branche sur l'API de son côté (voir leurs README).

## Points d'attention

- Ajouter un onglet : un module dans son paquet (`/nouvel-ecran` pour la structure, sans route), une ligne dans
  `TABS`, un enfant de `TabSlider` **dans le même ordre**, la dépendance dans `package.json`, puis `npm install`.
- Nouveau générateur : une adresse dans `SALES_ROUTES`, un `kind` dans `new-document-page.tsx`, une route mince
  `app/src/app/(app)/ventes/<type>/page.tsx`, et `createHref` passé à l'onglet du module.
- Les modules sont montés avec une `key` par entreprise : changer d'entreprise remet filtres et sélection à zéro.
