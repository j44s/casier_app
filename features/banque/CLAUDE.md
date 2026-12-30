@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : `ui/` passe par `application/` (`useBanque`, `useBridgePayment`) ; les règles
  vivent dans `domain/` et restent pures (date du jour passée en paramètre).
- Toute donnée persistée passe par `infrastructure/banque-repository.ts` ; ne pas changer la clé `casier.banque.v1`
  ni le format `BanqueState` sans migration.
- Cet écran n'importe **jamais** `@casier/documents` (ADR 0012) : les volets de paiement reçoivent un
  `InvoiceSummary` et des rappels. `domain/payment.ts` est lu par le serveur de documents : le garder sans React ni
  navigateur, et ne changer `PaymentRecord` / `parsePaymentRecord` qu'en gardant les paiements déjà enregistrés
  lisibles.
- Droits : `can("banque", action)` pour chaque action (connecter, synchroniser, retirer, payer).
- Textes dans `src/i18n/{fr,en}.json`, puis `npm run i18n` ; le domaine renvoie des identifiants (erreurs comprises).
- Vérifier : `npm run typecheck` depuis la racine, puis une capture de `/banque`, `/banque/reglages` et des volets
  du viewer sur une facture fournisseur impayée.
