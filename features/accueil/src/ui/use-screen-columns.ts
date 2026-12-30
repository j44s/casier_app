"use client";

import { useSyncExternalStore } from "react";

import type { Columns } from "../domain/layout";

/**
 * Nombre de colonnes de la grille selon la largeur de la fenêtre : à partir de `minWidth` px, `cols` colonnes. Mêmes
 * seuils pour l'accueil et son réglage (qui propose aussi de régler les autres tailles d'écran).
 */
const SCREENS: readonly { cols: Columns; minWidth: number }[] = [
  { cols: 12, minWidth: 1280 },
  { cols: 9, minWidth: 1024 },
  { cols: 6, minWidth: 640 },
  { cols: 4, minWidth: 0 },
];

const queries = () => SCREENS.map((s) => window.matchMedia(`(min-width: ${s.minWidth}px)`));

const subscribe = (onChange: () => void) => {
  const list = queries();
  for (const q of list) q.addEventListener("change", onChange);
  return () => list.forEach((q) => q.removeEventListener("change", onChange));
};

const current = (): Columns => SCREENS.find((s) => window.matchMedia(`(min-width: ${s.minWidth}px)`).matches)!.cols;

/** Nombre de colonnes pour la fenêtre actuelle ; 12 au rendu serveur (corrigé dès l'hydratation). */
export const useScreenColumns = () => useSyncExternalStore(subscribe, current, () => 12 as Columns);
