# @casier/devis — Devis

Module des ventes (sans page, ADR 0001) : les devis de l'entreprise ouverte. Affiché par l'écran Ventes, onglet
« Devis » (`/ventes`), et son générateur (`/ventes/devis`) : le facturier (`@casier/facturier`) avec les
**conditions propres au devis** (ADR 0014).

## Parcours

- **Liste** (`ui/quotes-tab.tsx`, `QuotesTab`) : filtre par état **Tous / En cours (nombre) / Accepté / Refusé /
  Expiré**, bouton **Brouillon** à part (les brouillons n'apparaissent que là) ; recherche par client ou numéro,
  interrupteur « Non envoyés » ; colonnes Client (et numéro), Date d'émission, Date d'expiration, Montant TTC, État
  (pastille, avion si envoyé). Menu : Reprendre le brouillon, Marquer comme envoyé, accepté, refusé, **Facturer** (devis
  accepté : `invoiceHref?devis=<id>`, le générateur de facture prérempli) ; supprimer un brouillon.
- **« Créer un devis »** (`createHref`, donné par l'écran) ouvre le générateur (`ui/quote-editor.tsx`,
  `QuoteEditor`) ; « Reprendre le brouillon » l'ouvre avec `?id=<devis>`.
- **Générateur** (disposition commune avec la facture et l'avoir) : propriétés d'en-tête **Validité** (15 à 90 jours,
  « jusqu'au … ») et **Paiement** (un moyen, obligatoire ; virement grisé tant que l'émetteur n'a pas d'IBAN et de
  BIC) ; section **Conditions** (`ui/quote-conditions.tsx`) en blocs-formulaires repliés (« Valider » / « Annuler ») :
  Livraison (catégorie déduite des lignes, délai de livraison de 120 caractères, adresse de livraison différente
  avec « Reprendre l'adresse du client ») et Mention particulière. Aperçu : conditions et « Bon pour accord ».
  « Enregistrer le brouillon » garde un brouillon sans numéro ; « Générer le devis » attribue le numéro suivant de
  l'année (D-AAAA-NNN) et le passe « En cours ».

## Structure

```
src/
  domain/quote.ts                  Quote (+ content : le document du facturier), quoteState (expiré déduit de la date),
                                   filterQuotes, countByState, canAnswer
  domain/quote-conditions.ts       QuoteConditions, DEFAULT_QUOTE_CONDITIONS, VALIDITY_DAYS, quoteValidUntil,
                                   quoteConditionIssues
  infrastructure/
    quotes-repository.ts           quotesOf(companyId) : Store par entreprise
    demo-data.ts                   six devis datés par rapport au premier chargement
  application/use-quotes.ts        useQuotes : quotes, markSent, answer, save, remove, restore
  ui/quotes-tab.tsx                liste (QuotesTab)
  ui/quote-editor.tsx              générateur (QuoteEditor : facturier + conditions du devis)
  ui/quote-conditions.tsx          formulaire et aperçu des conditions, « Bon pour accord »
  i18n/                            fr.json, en.json ; messages.ts généré
```

## Données et persistance

| Donnée                | Clé localStorage              | Portée         |
| --------------------- | ----------------------------- | -------------- |
| Devis de l'entreprise | `casier.devis.v1.<companyId>` | par entreprise |

Montant TTC en centimes. « Expiré » n'est jamais enregistré : un devis en cours dont `validUntil` est passé.
`content` (facultatif) : le document complet rédigé avec le facturier (`SalesDocument<QuoteConditions>`) ; les
devis de démonstration n'en ont pas (un brouillon de démonstration rouvert reprend son client et sa date). La copie
de travail du générateur est au facturier.

## Droits

`rights` vient de l'écran (Ventes : service `devis`) : `create` (créer, reprendre un brouillon ; sans lui le
générateur est en lecture seule), `update` (envoyer, accepter, refuser), `delete` (supprimer un brouillon).

## Utilisé ailleurs

`features/ventes` : `QuotesTab` (onglet) et `QuoteEditor` (`src/new-document-page.tsx`). Dépend de
`@casier/tiers` (`useTiers("client")`) et de `@casier/facturier`.

## Migration

Remplacer `infrastructure/quotes-repository.ts` par l'API ; `quoteState` peut rester côté client ou passer au
serveur. Le numéro doit être attribué par le serveur à la génération (aujourd'hui `nextNumber` côté navigateur).
Les démonstrations référencent les identifiants des clients de démonstration.
