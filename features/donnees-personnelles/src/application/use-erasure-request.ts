import { useCallback } from "react";

import { useCurrentAccount } from "@casier/account/lib/profile-store";
import { useStore } from "@casier/ui/hooks/use-store";

import { erasureOf } from "../infrastructure/erasure-repository";

/** Demande d'effacement du compte connecté, et actions pour la faire ou l'annuler. */
export function useErasureRequest() {
  const account = useCurrentAccount();
  const store = erasureOf(account.id);
  const request = useStore(store);
  const submit = useCallback((reason: string) => store.set({ requestedAt: new Date().toISOString(), reason }), [store]);
  // Annuler efface la clé (rien d'enregistré).
  const cancel = useCallback(() => store.reset(), [store]);
  return { request, submit, cancel };
}
