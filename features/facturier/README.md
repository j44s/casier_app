# @casier/facturier — Générateur de documents de vente

Module sans page (ADR 0001) : le **générateur commun** des devis, factures et avoirs (ADR 0014). Il fournit le
document, ses calculs et l'éditeur ; chaque module de document (`@casier/devis`, `@casier/factures`) y branche ses
**conditions** et enregistre le résultat dans ses propres données.

## Parcours (éditeur « à la Notion »)

- **En-tête** : titre, propriétés libellé / valeur (numéro « Brouillon » jusqu'à la génération, date d'émission, et
  celles du type de document : validité du devis…), « Enregistré dans ce navigateur », « Recommencer ». À droite des
  propriétés, le **logo** (`LogoField`) : zone à cliquer ou où déposer une image (PNG, JPG, SVG, WebP, 2 Mo), réduite
  à 480 × 240 px ; il est copié dans le document et enregistré sur la fiche de l'entreprise pour les suivants.
- **Feuille** : sous l'en-tête, le document (propriétés, émetteur, client, lignes, conditions) est une carte blanche
  posée sur le fond grisé de la page (fond donné par l'écran qui l'affiche, `features/ventes`).
- **Émetteur** : résumé de la fiche de l'entreprise ; un clic (ou « Modifier ») ouvre le formulaire dans un panneau
  latéral, comme le client (identité, coordonnées, fiscalité, banque, franchise en base de TVA…), sur une copie :
  « Appliquer au document » la reporte (champs obligatoires vérifiés), « Annuler » la jette. Modifications pour ce
  document seulement ; « Reprendre la fiche de l'entreprise » (pied du panneau) recopie la fiche dans le formulaire.
- **Client** : recherche dans la base clients qui s'ouvre sur place (Entrée prend le premier), « Nouveau client »
  et « Modifier la fiche » avec le formulaire du module clients.
- **Lignes** : tableau éditable sans cadre (désignation, nature **Bien / Service**, détail dépliable, quantité, unité,
  prix HT avec `AmountInput`, remise %, TVA, montant HT). La nature vient de l'article (verrouillée) ou se choisit pour
  une ligne libre ; elle donne la **catégorie de l'opération** (`operationCategory` : que des biens, que des services,
  ou les deux), affichée en lecture seule dans les conditions. **Glisser-déposer** à la poignée (à gauche de la ligne au
  survol ; flèches haut / bas au clavier), « Monter » / « Descendre » dans le menu ; « Ajouter une ligne » ouvre sur
  place la recherche d'articles (article incomplet signalé), « Ligne libre », « Nouvel article » (panneau du module
  articles, l'article est ajouté à la base puis à la ligne). Menu de ligne : dupliquer, supprimer (avec « Annuler »).
  Sur mobile, chaque ligne s'empile.
- **Conditions** : fournies par le module du document (emplacement `conditions`).
- **Sommaire** collant à droite (≥ lg) : coche par section, barre de progression, défilement doux.
- **Barre collée en bas** : total HT, TVA, remise globale %, TTC ; Aperçu, Enregistrer le brouillon, Générer.
  **Aperçu et Générer restent grisés** tant que les quatre sections du sommaire (émetteur, client, lignes,
  conditions) ne sont pas complètes ; à côté, « À compléter : … » (sur mobile « N sections à compléter ») affiche
  les erreurs des sections et descend à la première. « Enregistrer le brouillon » reste toujours possible.
- **Aperçu** : document A4 sur fond blanc dans une fenêtre plein écran ; « Imprimer » ouvre la feuille seule dans
  une fenêtre d'impression (PDF possible).

## Structure

```
src/
  domain/sales-document.ts        SalesDocument<C>, Emitter (copie de CompanyInfo), Customer (Client), Line ;
                                  newDocument, newLine, lineIssues, lineNet, documentTotals (remise globale par taux,
                                  franchise de TVA), commonSections, emitterMissing, nextNumber (D-/F-/AV-AAAA-NNN),
                                  PAYMENT_METHODS (un seul par document), hasBankDetails, bankDetailsMissing,
                                  withAvailablePayment (pas de virement préchoisi sans IBAN), operationCategory,
                                  moveLine, DeliveryAddress, COUNTRIES, deliveryAddressIssues ; reprise des données
                                  anciennes : documentFrom, paymentMethodFrom, deliveryAddressFrom
  infrastructure/
    working-copies-repository.ts  workingCopyOf(clé) : copie de travail en cours de rédaction
  application/use-working-copy.ts useWorkingCopy(kind, sourceId, create) : doc, update, discard, companyEmitter ;
                                  useSaveCompanyLogo (logo sur la fiche de l'entreprise)
  ui/
    document-editor.tsx           DocumentEditor (assemble tout ; emplacement `conditions`, `properties`)
    emitter-block, customer-block, lines-block, totals-bar, outline, document-preview, logo-field
    condition-blocks.tsx          briques communes aux trois documents : PaymentProperty (propriété
                                  « Paiement »), ConditionBlocks, DeliveryBlock, MentionBlock,
                                  CountedTextarea, FieldError
    condition-fields.tsx          champs à assembler : ChoiceChips, PaymentMethodChips,
                                  OperationSummary, DeliveryAddressFields, useDeliveryAddressText,
                                  ConditionBlock (bloc replié avec résumé qui s'ouvre en
                                  formulaire : copie éditée, « Valider » si complet, « Annuler »)
    editor-parts.tsx              DocSection, Property, Collapse, SectionCheck, GHOST_FIELD (champ sans cadre)
  i18n/                           fr.json, en.json ; messages.ts généré
```

## Brancher un type de document

Dans le module du document (exemple : `features/devis/src/ui/quote-editor.tsx`) :

1. `domain/` : le type des conditions, leurs valeurs par défaut et leurs contrôles.
2. `ui/` : les propriétés d'en-tête, les blocs de conditions et leur rendu dans l'aperçu, avec les briques communes
   (`condition-blocks.tsx`). Disposition commune, à garder pour que les documents se ressemblent :
   - en-tête : Numéro, Date d'émission, puis le « quand / sur quoi » du document (Validité, Échéance, Facture
     d'origine…), puis « Paiement » (`PaymentProperty`, avec l'émetteur : sans IBAN ni BIC, la puce « Virement » est
     grisée avec « Compléter l'émetteur » ; les modules passent leur document de départ par `withAvailablePayment`) ;
   - section Conditions : blocs-formulaires repliés (`ConditionBlocks`, `ConditionBlock` avec `value`, `onCommit`,
     `issuesOf`) — Livraison (`DeliveryBlock`), blocs propres au document, Mention particulière (`MentionBlock`) en
     dernier. Un bloc ne s'enregistre que complet (champs obligatoires marqués *) ; les propriétés d'en-tête
     affichent leurs erreurs tout de suite.
3. Un éditeur qui appelle `useWorkingCopy(kind, draftId, create)` puis rend `DocumentEditor` avec `conditions`
   (`form`, `complete`, `preview`, `previewFooter`) et ses propriétés d'en-tête ; « Générer » et « Enregistrer le
   brouillon » enregistrent le document dans le module (`content`), puis `discard()`.

Options de `DocumentEditor` : `properties` (nœud, ou fonction de `showErrors`), `notice` (note sous l'en-tête),
`paidCents` (acompte : « Restant à payer »), `amountDueLabel` (libellé du net dans l'aperçu, « Net à rembourser »
pour un avoir), `onCustomerChange(doc, client)` (préremplir les conditions au choix du client).

## Données et persistance

| Donnée           | Clé localStorage                                         | Portée                     |
| ---------------- | -------------------------------------------------------- | -------------------------- |
| Copie de travail | `casier.facturier.v2.<companyId>.<kind>.<nouveau \| id>` | par entreprise et document |

Enregistrée à chaque frappe ; effacée à l'enregistrement du brouillon ou à la génération. `null` tant que la fiche
de l'entreprise n'est pas chargée (squelette). Quantités, prix et remises en écriture canonique (« 1,5 »,
« 12,50 », « 10 ») ; totaux en centimes. v2 : moyen de paiement unique, adresse de livraison détaillée, nature des
lignes (les copies v1 sont abandonnées). Les documents enregistrés par les modules (`content`) sont remis à la forme
actuelle à la lecture (`documentFrom` + la reprise des conditions du module, dans leur `parse`).

## Droits

Aucun `can` ici : `readOnly` vient du module (`!rights.create`).

## Utilisé ailleurs

`@casier/devis` (`QuoteEditor`), `@casier/factures` (`InvoiceEditor`, `CreditEditor`).

## Migration

La copie de travail peut rester locale ; à défaut, un `PUT /api/brouillons/<id>` régulier. Les numéros
(`nextNumber`) doivent être attribués par le serveur à la génération (unicité, séquence sans trou). L'aperçu
deviendra un PDF généré côté serveur.

## Points d'attention

- `DocumentEditor` est contrôlé : il ne sauvegarde rien lui-même.
- L'émetteur est une copie : modifier la fiche de l'entreprise ne change pas un document déjà commencé
  (« Reprendre la fiche »).
- Le client du document est une copie de la fiche au moment du choix (le document garde ce qui a été facturé).
- `openEmitter()` déplie l'émetteur depuis une condition (« Compléter l'émetteur » du virement).
