---
name: react-casier
description: Conventions React 19 / Next.js 16 / Base UI / Tailwind v4 du projet Casier — composants, hooks, état, accessibilité, responsive, mode sombre, animations. À consulter avant d'écrire ou de revoir un composant React dans features/ ou packages/ui.
---

# React dans Casier

## Composants

- Fonctions nommées, un composant principal par fichier dans `ui/`, petits composants privés en dessous.
  Favoriser un type nommé pour les props (`type FooProps = { value: string; onChange: (v: string) => void }`),
  surtout dès qu'il y a plusieurs props ou une documentation par champ ; le typage en ligne reste réservé aux cas
  triviaux (1 prop simple).
- `"use client"` en tête des pages et des composants interactifs. Les hooks de `application/` n'en ont pas besoin.
- Pas de logique métier dans un composant : calcul → fonction pure de `domain/`, donnée → hook de `application/`.
- Dériver plutôt que synchroniser : pas de `useEffect` qui recopie une prop dans un état ; calculer pendant le
  rendu (`useMemo` seulement si c'est coûteux). `useEffect` = synchronisation avec l'extérieur (DOM, abonnement,
  URL) uniquement.
- Réinitialiser l'état d'un formulaire quand l'objet change : `key={objet.id}` sur le composant, pas un effet.
- Listes : `key` stable (id), jamais l'index si la liste bouge.
- Identifiants de formulaires : `useId()`.

## Base UI (shadcn de `packages/ui`) — pas Radix

- `asChild` n'existe pas : `<Button render={<Link href="/x" />} nativeButton={false}>`.
- Contrôlé : `open` / `onOpenChange`, `value` / `onValueChange` (le second argument est un détail d'événement).
- `Select` : passer `items` pour afficher le libellé de la valeur sélectionnée.
- Nouveau composant shadcn : l'ajouter dans `packages/ui/src/components`, adapté à Base UI, jamais dans un écran.

## Mise en page

- Base de tout écran : `PageStack` > `div.grid.page-container.grid-cols-[minmax(0,1fr)].gap-6.py-8`, `h1` + description.
- Onglets : `StickyTabBar` + `Tabs variant="line"` + `TabSlider` ; onglet courant dans le hash (`#collecte`).
- Modification d'un objet : panneau latéral `Sheet side="right"` (skill `/formulaire-sheet`). Confirmation
  destructive : `AlertDialog`. Retour d'action : `toast.success(...)` de sonner, avec « Annuler » si réversible.
- Listes de données : `DataTable` (`SearchField`, `SortableHead`, `usePagination`, `TablePagination`, `EmptyState`)
  et `filters` (`FacetFilter`, `PeriodFilter`, `FilterChip`).
- Mobile d'abord : tester à 390 px. Actions principales masquées sous `lg` → bouton flottant
  (`fixed right-5 bottom-5 size-14 rounded-full lg:hidden`). Textes longs : `truncate` + `min-w-0` sur le parent flex.
- Couleurs : jetons du thème (`bg-muted`, `text-muted-foreground`, `border`, `text-primary`) ; le mode sombre suit
  `prefers-color-scheme` (`dark:`). Le primaire est orangé : ne pas l'utiliser en fond pâle pour une simple
  information (ça ressemble à une erreur) → `bg-muted/50`.
- Icônes lucide-react, `size-4` dans les boutons (déjà géré par `Button`).

## Accessibilité

- Bouton icône seul : `aria-label` (ou `<span className="sr-only">`). Champs : `<Label htmlFor>` ou `aria-label`.
- Erreurs de formulaire : `aria-invalid` + message lié (`aria-describedby`).
- Graphiques : tableau équivalent pour lecteurs d'écran (`SrTable` de tableau-de-bord) ; animations coupées si
  `prefers-reduced-motion`.

## Hydratation

- Ce qui dépend du navigateur (localStorage, date courante, `Math.random`) ne doit pas changer le premier rendu :
  passer par un store (`initial` côté serveur) ou afficher un `Skeleton` tant que la valeur est `null`.

## Next.js 16

- Lire `node_modules/next/dist/docs/` avant toute API inhabituelle (cette version diffère des habitudes).
- Navigation : `useRouter` / `usePathname` de `next/navigation`, `Link` de `next/link`.
- Les fichiers de `app/src/app` ne contiennent pas de logique (ADR 0001).
