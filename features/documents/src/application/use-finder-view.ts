"use client";

import { useStore } from "@casier/ui/hooks/use-store";

import type { FinderView } from "../domain/finder";
import { finderViewStore } from "../infrastructure/finder-view-store";

/** Vue de l'explorateur (icônes ou colonnes), retenue par le navigateur. */
export function useFinderView(): [FinderView, (view: FinderView) => void] {
  return [useStore(finderViewStore), finderViewStore.set];
}
