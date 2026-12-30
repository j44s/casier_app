@README.md

## Règles pour ce module

- Paquet sans page (ADR 0001) : `domain/` (pur) ← `application/` ← `ui/` ; `infrastructure/` uniquement appelée par
  `application/`. Ne pas exporter `./infrastructure/*` dans `package.json`.
- Partage d'état via `Store` (`@casier/core/store` + `useStore`), jamais de React Context/Provider (ADR 0003).
- Ne jamais lire `navigator.onLine` ou `window` au premier rendu : uniquement dans `useEffect` (hydratation SSR).
- Textes dans `src/i18n/{fr,en}.json` (ADR 0009), puis `npm run i18n` (ne jamais modifier `messages.ts`).
- Pour les futurs composants `ui/` : types de props nommés `type <Composant>Props = { ... }` et syntaxe objet `cn(...)`
  sans ternaire dans `className` (ADR 0001, ADR 0005).
- Vérifications de fin de tâche : `npm run fmt -- features/system-status/`, `npm run lint`, `npm run typecheck`,
  `npm run arch:check -- system-status`, `npm run deadcode` (ADR 0015).
