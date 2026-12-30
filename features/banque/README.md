# @casier/banque — Comptes bancaires

Comptes bancaires de l'entreprise, dans l'espace entreprise : soldes et transactions (`/banque`), réglages
(`/banque/reglages`), et les volets « Payer » / « Déclarer un paiement » du viewer des factures. **Maquette** :
l'agrégateur bancaire (Bridge) est simulé, aucune banque n'est contactée ; seuls les paiements des factures sont
enregistrés par le serveur (ADR 0012).

## Parcours

- **Comptes et transactions** (`page.tsx`) :
  - cartes des comptes qui défilent (`ui/account-cards.tsx`) : banque, type, 4 derniers chiffres, solde, courbe du
    solde sur 30 jours ; une carte à débit différé indique son compte de débit. Un clic filtre la liste sur le compte ;
    la dernière carte ouvre « Connecter une banque » ;
  - indicateurs du mois : entrées, sorties (en euros) et « À justifier » (transactions sans pièce, cliquable) ;
  - filtres (`ui/transaction-list.tsx`) : tous / débits / crédits, recherche dans le libellé, période, montant
    minimum et maximum, « À justifier » ;
  - tableau paginé (20 par page par défaut, `TablePagination` de `@casier/ui`), trié par date décroissante ou par
    montant : date, libellé nettoyé (`merchantOf`), moyen de paiement, montant d'origine en devise, compte, badge de
    la pièce liée ou « À justifier », montant ; nouveaux filtres = retour à la première page ;
  - détail d'une transaction dans un `Sheet` (`ui/transaction-sheet.tsx`) : libellé brut de la banque, taux de
    change, pièce justificative (retirable), note ;
  - « Mis à jour il y a… » synchronise toutes les banques ; « Gérer mes banques » ouvre les réglages.
- **Connecter une banque** (`ui/connect-bank.tsx`) : recherche dans le catalogue (sans accents), puis connexion
  simulée (« Connexion sécurisée via Bridge »), qui ajoute deux comptes de démo et leurs transactions.
- **Réglages** (`settings-page.tsx`, onglets dans l'adresse : `#banques`, `#iban`, `#paiements`) :
  - **Banques** (`ui/settings/banks-tab.tsx`) : liste à gauche, détail à droite ; statut (synchronisé, à
    reconnecter, erreur), synchroniser / reconnecter, synchronisation automatique, comptes, retirer la banque ;
  - **IBAN fournisseurs** (`ui/settings/ibans-tab.tsx`) : IBAN masqués (afficher / masquer), ajout avec contrôle
    (clé mod 97, longueur), suppression. Utilisés par « Payer » ;
  - **Paiements** (`ui/settings/payments-tab.tsx`) : compte à débiter par défaut, moyens de paiement proposés à la
    déclaration, rapprochement automatique.
- **Volets du viewer** (`ui/payment/*`, affichés par `@casier/documents`) :
  - **Déclarer un paiement** (`declare-payment-side.tsx`) : récapitulatif de la facture (reste à payer), date,
    montant (au plus le reste), moyen de paiement (ceux des réglages), commentaire (255 caractères) ;
  - **Payer** (`bridge-payment-side.tsx`, factures fournisseur) : motif (50 caractères), compte à débiter, IBAN du
    fournisseur (ajout sur place s'il manque, comme une banque) ; puis écran « paiement en cours » : redirection
    vers la banque, validation forte (code de démo `123456`), exécution, confirmation. Le débit est ajouté aux
    transactions, lié à la facture si le rapprochement automatique est actif.

## Structure

```
src/
  domain/
    bank.ts                    catalogue des banques (couleur, pas de logo), BankConnection, BankAccount, recherche
    transaction.ts             Transaction, filtres, tri (sortTransactions), flux, historique du solde, merchantOf
    payment.ts                 PaymentRecord, InvoiceSummary, PAYMENT_MEANS, déclaration (brouillon, validation),
                               parsePaymentRecord (utilisé par le serveur de documents)
    iban.ts                    SupplierIban, ibanOf (contrôle, format et masque : @casier/core/iban)
    state.ts                   BanqueState, BankSettings ; ajout / retrait / mise à jour (fonctions pures)
  infrastructure/
    banque-repository.ts       store par entreprise, Bridge simulé (connexion, synchro, redirection, exécution)
    demo-data.ts               comptes, 3 mois de transactions, IBAN de démo
  application/
    use-banque.ts              useBanque() : état, synchronisations en cours, actions
    use-bridge-payment.ts      useBridgePayment(invoice, onPaid) : étapes du paiement Bridge
  ui/                          cartes, liste, filtres, détail, connexion, onglets des réglages, volets de paiement
  i18n/                        fr.json, en.json (espace « banque »), messages.ts généré
  page.tsx, settings-page.tsx
```

## Données et persistance

| Donnée                                                   | Clé localStorage               | Portée     |
| -------------------------------------------------------- | ------------------------------ | ---------- |
| Connexions, comptes, transactions, IBAN, réglages (état) | `casier.banque.v1.<companyId>` | entreprise |

Les paiements des factures ne sont **pas** ici : ils sont sur le fichier (`Item.payments`), enregistrés par
`POST /api/items/:id/payments` de `@casier/documents`, qui les vérifie avec `parsePaymentRecord`.

## Droits

Service `banque` (`packages/core/src/services.ts`), groupe entreprise : `read` (voir), `create` (connecter une banque),
`update` (synchroniser, IBAN fournisseurs, réglages, notes, payer, déclarer), `delete` (retirer une banque).
**Réservé au rôle adhérent** (`roles: ["adherent"]`) : ni le collaborateur du cabinet (même avec `*`) ni l'invité ne
l'ont ; l'écran, les réglages et les boutons « Payer » / « Déclarer un paiement » du viewer leur sont masqués, et le
serveur refuse leurs paiements (403, `viewer.bankActions` vide).

## Utilisé ailleurs

- `features/documents` : `domain/payment` (format et validation des paiements, `PaymentMeans`),
  `ui/payment/declare-payment-side`, `ui/payment/bridge-payment-side`, et l'espace de traductions `banque`
  (moyens de paiement). Les volets reçoivent un `InvoiceSummary` et des rappels : cet écran n'importe jamais
  `documents`.

## Migration vers une vraie API

1. Remplacer le store de `infrastructure/banque-repository.ts` par un client HTTP (skill `/migration-api`) :
   connexions, comptes, transactions, IBAN, réglages ; les fonctions pures de `domain/state.ts` passent côté serveur.
2. Remplacer les délais simulés par Bridge (création d'utilisateur, connexion par redirection, webhooks de
   synchronisation, initiation de paiement). La validation forte se fait alors chez la banque, pas dans le volet.
3. Lier la transaction de débit au paiement côté serveur (aujourd'hui ajoutée dans le navigateur après le paiement).

## Points d'attention

- Montants signés : négatif = débit. Arrondis avec `round2` ; les totaux mélangent seulement des euros.
- Pas de logo de banque (marques) : pastille aux initiales et couleur du catalogue.
- Rapprochement seulement automatique, et seulement pour un paiement fait depuis une facture ; pas de rapprochement
  manuel ni d'avoir pour l'instant (ADR 0012).
- La transaction simulée (navigateur) et le paiement (serveur) peuvent diverger si le stockage du navigateur est vidé.
