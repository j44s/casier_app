# 0005. Design system shadcn sur Base UI, Tailwind v4

- Statut : Acceptée
- Date : 2026-12-11 (décision antérieure, consignée a posteriori)

## Contexte

Les écrans doivent se ressembler (en-tête, onglets, tableaux, panneaux latéraux) et rester accessibles au clavier et
aux lecteurs d'écran.

## Décision

- Composants shadcn générés sur **Base UI** (pas Radix) dans `packages/ui/src/components`. Spécificités de Base UI :
  la prop `render` remplace `asChild`, et un bouton qui rend un autre élément prend `nativeButton={false}`.
- Tailwind v4 ; thème et utilitaires (`page-container`…) dans `packages/ui/src/styles/globals.css`. Le mode sombre suit
  `prefers-color-scheme`.
- Briques communes : `PageStack` + `div.page-container` pour la base de chaque écran (`width: 100%`, centré avec
  `margin-inline: auto`, `max-width: 1200px` puis `1440px` à partir de `1440px` ; défini dans
  `packages/ui/src/styles/globals.css`, à utiliser systématiquement pour toute nouvelle feature plutôt qu’un `max-w-*`
  ad hoc), `StickyTabBar` + `TabSlider` pour les onglets, `Sheet` (panneau latéral) pour les modifications, `DataTable`
  et `filters` pour les listes, `Initials`.
- Icônes lucide-react, notifications éphémères sonner.
- Les fichiers shadcn de `packages/ui` peuvent exporter plus que ce qui est utilisé : ils sont régénérables et ne sont
  pas nettoyés.
- Complément (2026-12-14) : les composants **développés pour le projet** (pas générés par shadcn) vont dans
  `packages/ui/src/custom/` (import `@casier/ui/custom/<nom>`), pour ne pas les mélanger aux fichiers shadcn de
  `components/`. Premier composant : `AmountInput` (montant saisi comme sur un terminal de paiement). Les briques
  plus anciennes (`page-stack`, `tab-slider`, `data-table`, `filters`, `fullscreen-dialog`, `initials`,
  `recipients-input`) sont encore dans `components/`.
- Complément (2026-12-21) : toute composition conditionnelle de `className` passe par `cn(...)`
  (`@casier/ui/lib/utils`, fondé sur `clsx` et `tailwind-merge`) en **syntaxe objet**
  (`cn("base", { "classe-a": condition, "classe-b": !condition })`), sans expression ternaire (`condition ? "a" : "b"`)
  dans `className`. Les fichiers shadcn générés (ex. `packages/ui/src/components/sidebar.tsx`) ne sont pas retouchés
  afin de rester régénérables.

## Conséquences

- Un nouveau composant shadcn s'ajoute dans `packages/ui`, jamais dans un écran.
- Les exemples shadcn trouvés en ligne (Radix) doivent être adaptés (`asChild` → `render`).
