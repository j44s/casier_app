@README.md

## Règles pour cet écran

- Ne pas changer l'apparence des graphiques ni leurs animations sans demande explicite (palette validée, durées,
  easing `EASE`).
- Les données passent par `application/use-dashboard.ts` : `ui/` et `page.tsx` n'importent jamais `infrastructure/`.
- Tout graphique doit avoir son `SrTable` (lecteurs d'écran) et respecter `prefers-reduced-motion`.
- Pour rejouer l'animation d'entrée, changer la `key` du graphique (période, entreprise), pas son état interne.
- Montants, mois et dates : `useFormats()` (`ui/use-formats.ts`, d'après `euros` / `compactEuros` de
  `domain/dashboard.ts`), jamais `"fr-FR"` en dur.
- Textes : `src/i18n/fr.json` et `en.json`, puis `npm run i18n`. Le domaine renvoie des identifiants (postes de
  charges, délais de paiement), traduits dans `page.tsx` ; les noms de clients sont des données.
