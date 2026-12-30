/*
 * Droit à l'oubli (maquette) : la demande est seulement enregistrée dans le navigateur, par compte ; rien n'est
 * réellement supprimé.
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

import type { ErasureRequest } from "../domain/erasure";

/** Demande d'effacement d'un compte (`null` : aucune, rien d'enregistré). */
export const erasureOf = storeFamily((accountId: string) =>
  createLocalStore<ErasureRequest | null>({ key: `casier.legal.erasure.${accountId}`, initial: null }),
);
