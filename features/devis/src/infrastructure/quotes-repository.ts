/*
 * Persistance (maquette) : les devis de chaque entreprise dans le navigateur. Seul fichier à remplacer pour brancher
 * une vraie API (voir README, « Migration »).
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

import { documentFrom } from "@casier/facturier/domain/sales-document";

import type { Quote } from "../domain/quote";
import { quoteConditionsFrom } from "../domain/quote-conditions";
import { demoQuotes } from "./demo-data";

export const quotesOf = storeFamily((companyId: string) =>
  createLocalStore<Quote[]>({
    key: `casier.devis.v1.${companyId}`,
    initial: [],
    seed: () => demoQuotes(new Date()),
    // Les documents enregistrés avant un changement de forme sont remis à la forme actuelle.
    parse: (stored) =>
      Array.isArray(stored)
        ? (stored as Quote[]).map((q) =>
            q.content ? { ...q, content: documentFrom(q.content, quoteConditionsFrom) } : q,
          )
        : [],
  }),
);
