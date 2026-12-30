"use client";

import { useCurrentAccount } from "@casier/account/lib/profile-store";
import { useStore } from "@casier/ui/hooks/use-store";

import { type Columns, type Grid, type HomeLayout, hasOwnLayout, layoutFor, withLayouts } from "../domain/layout";
import { homeLayoutOf } from "../infrastructure/layout-store";

/**
 * Dispositions de l'accueil de la personne connectée (les mêmes pour toutes ses entreprises), une par nombre de
 * colonnes, remises d'aplomb d'après les widgets du registre (fournis par `ui/` dans chaque `Grid`).
 */
export function useHomeLayout() {
  const store = homeLayoutOf(useCurrentAccount().id);
  const stored = useStore(store);
  return {
    /** Disposition affichée pour cette grille (enregistrée, adaptée d'une autre grille, ou de première visite). */
    layoutFor: (grid: Grid) => layoutFor(stored, grid),
    /** Cette grille a-t-elle sa propre disposition (sinon, elle suit celle d'une autre grille) ? */
    hasOwn: (grid: Grid) => hasOwnLayout(stored, grid),
    /** Enregistre ces dispositions, sans toucher à celles des autres nombres de colonnes. */
    save: (layouts: Partial<Record<Columns, HomeLayout>>) => store.set(withLayouts(stored, layouts)),
  };
}
