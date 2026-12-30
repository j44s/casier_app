"use client";

import { useSyncExternalStore } from "react";

import type { Store } from "@casier/core/store";

/**
 * Valeur d'un Store (@casier/core/store), re-rendue à chaque changement.
 * Côté serveur et au premier rendu : `store.initial` (pas d'écart d'hydratation).
 */
export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}
