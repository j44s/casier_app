@README.md

## Règles pour cet écran

- Tous les montants sont stockés en **centimes** (`*Cents`) et saisis via `AmountInput` (`@casier/core/amount`).
- Les calculs (solde théorique, totaux ventes/encaissements, écart, blocages de clôture) vivent uniquement dans `domain/cash-journal.ts`.
- Ne pas utiliser `useSearchParams` dans `entry-page.tsx` : lire `?date=` et `?caisse=` après hydratation pour garder la route statique.
- Ne pas changer la clé `casier.journal-caisse.v1` ni la forme des données sans migration dans `parse`.
- Textes dans `src/i18n/{fr,en}.json`, puis `npm run i18n`.
