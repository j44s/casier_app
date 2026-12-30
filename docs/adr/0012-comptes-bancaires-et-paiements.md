# 0012. Comptes bancaires et paiement des factures

- Statut : Acceptée
- Date : 2026-12-12

## Contexte

Les entreprises veulent voir leurs comptes bancaires dans Casier, justifier leurs mouvements par les pièces du coffre,
et payer ou déclarer le paiement d'une facture depuis le viewer. Il faut décider où vit ce code (un écran à part ou
`documents`), où sont enregistrés les paiements, et comment simuler l'agrégateur bancaire (Bridge) dans la maquette.

## Décision

- **Un écran `features/banque`** (`@casier/banque`), dans l'espace entreprise : `/banque` (comptes et transactions)
  et `/banque/reglages` (onglets Banques, IBAN fournisseurs, Paiements). Le service `banque` de
  `packages/core/src/services.ts` porte les droits (`read`, `create`, `update`, `delete`). Il est réservé au rôle adhérent (`roles: ["adherent"]`,
  vérifié par `isGrantable`) : ni le cabinet (même avec `*`) ni l'invité n'y ont accès.
- **Données bancaires dans le navigateur**, par entreprise : un store `storeFamily` sur la clé
  `casier.banque.v1.<companyId>` (`infrastructure/banque-repository.ts`), avec des données de démo. Bridge est simulé
  par des délais (connexion, synchronisation, redirection, validation forte avec le code de démo `123456`, exécution).
- **Paiements enregistrés sur le fichier, par le serveur** : `Item.payments` (`InvoicePayment` : `PaymentRecord` du
  domaine banque, plus `id`, `at`, `by`), ajoutés par `POST /api/items/:id/payments`
  (`features/documents/src/server/storage.ts` › `addPayment`). Le serveur vérifie les droits (`documents:update` et
  `banque:update`), que le fichier est une facture non soldée, et le paiement avec `parsePaymentRecord` du domaine
  banque (montant au plus égal au reste à payer). La facture est payée quand les paiements couvrent son montant :
  `paymentDate` est alors renseignée, et l'activité `paid` est journalisée (ADR 0008).
- **Sens des dépendances** : `documents` dépend de `banque` (domaine pour le format et la validation, `ui/payment/*`
  pour les volets du viewer). `banque` n'importe jamais `documents` : ses volets reçoivent un `InvoiceSummary` et des
  rappels (`onSubmit`, `onPaid`, `onBack`).
- **Deux volets dans le panneau du viewer** (ADR 0008, emplacement `side`) : « Déclarer un paiement » (saisie
  manuelle, paiement partiel possible) et « Payer » (factures fournisseur : compte à débiter, IBAN du fournisseur,
  puis écran « paiement en cours » : redirection, validation forte, exécution, confirmation).
- **Rapprochement** : seulement automatique, pour un paiement fait depuis une facture (la transaction de débit est
  liée à la facture si le réglage « rapprochement automatique » est actif). Le rapprochement manuel et les avoirs
  viendront plus tard.

## Conséquences

- Les paiements, la partie qui compte pour la comptabilité, suivent déjà le modèle serveur visé ; les comptes et
  transactions pourront passer par une API comme les autres écrans (`/migration-api`) sans toucher au domaine.
- Le statut « Partiellement payée » s'ajoute aux factures (`invoiceStatus`).
- Deux sources de vérité dans la maquette : la transaction de débit simulée (navigateur) et le paiement (serveur)
  peuvent diverger si le stockage du navigateur est vidé.
- `documents` grossit d'une dépendance ; à surveiller si d'autres écrans ajoutent leurs volets au viewer.

## Alternatives écartées

- Tout mettre dans `documents` : l'écran est déjà le plus gros, et les comptes bancaires n'ont rien à voir avec le
  classement des fichiers.
- Paiements dans le store du navigateur de `banque` : le statut payé de la facture vit sur le serveur ; deux
  endroits pour la même information auraient vite divergé.
- `banque` qui dépend de `documents` pour lire les factures : crée un cycle avec les volets du viewer.
