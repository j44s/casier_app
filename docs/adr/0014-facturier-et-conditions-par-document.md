# 0014. Un générateur commun (facturier), des conditions par type de document

- Statut : Acceptée
- Date : 2026-12-14

## Contexte

Les devis, les factures et les avoirs se rédigent de la même façon : émetteur, client, lignes d'articles, remises,
totaux HT / TVA / TTC, aperçu. Seule la partie « Conditions » change vraiment : validité et bon pour accord pour un
devis, échéance et pénalités pour une facture, facture d'origine et motif pour un avoir. Trois éditeurs recopiés
divergeraient vite ; un seul éditeur qui connaît les trois types mélangerait leurs règles.

## Décision

- `@casier/facturier` porte le **générateur commun** : le document `SalesDocument<C>` (générique sur ses
  conditions `C`), les totaux, la numérotation, la copie de travail enregistrée automatiquement, et l'interface
  (`DocumentEditor` et ses blocs : émetteur, client, lignes, totaux, sommaire, aperçu). Il ne connaît aucun type de
  conditions.
- Chaque **module de document** fournit ses conditions : leur type et leurs règles (`domain/`), leur formulaire et leur
  rendu dans l'aperçu (`ui/`), et un éditeur (`QuoteEditor`…) qui branche le tout sur `DocumentEditor` par
  l'emplacement `conditions` (formulaire, complétude, aperçu) et des propriétés d'en-tête. Le facturier offre des
  champs à assembler (`condition-fields.tsx` : moyens de paiement, catégorie de l'opération), pas de formulaire.
- Le module enregistre le document dans **ses** données (`Quote.content`) ; le facturier ne garde que la copie de
  travail (`casier.facturier.v2.<entreprise>.<type>.<nouveau|id>`).
- L'écran (Ventes) possède les routes (`/ventes/<type>`) et les passe aux modules (`createHref`,
  `backHref`, `onDone`) : un module ne connaît pas les adresses.

Dépendances : `ventes → devis, factures → facturier → clients, articles, parametres-entreprise` (fiche de
l'entreprise pour l'émetteur) ; aucun cycle.

## Conséquences

- Ajouter un type de document (bon de commande, facture d'acompte) = un type de conditions et un éditeur dans son
  module, sans toucher au facturier.
- Une évolution du générateur (ligne de titre, acomptes) profite aux trois documents à la fois ; elle doit rester
  neutre vis-à-vis des conditions.
- L'émetteur est une copie de la fiche, modifiable pour un document seulement : la fiche de l'entreprise ne change
  qu'à son écran.
