/*
 * Persistance (maquette) : les factures de vente de chaque entreprise dans le navigateur. Seul fichier à remplacer
 * pour brancher une vraie API (voir README, « Migration »).
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

import { documentFrom } from "@casier/facturier/domain/sales-document";

import { creditConditionsFrom } from "../domain/credit-conditions";
import type { Invoice } from "../domain/invoice";
import { invoiceConditionsFrom } from "../domain/invoice-conditions";
import { demoInvoices } from "./demo-data";

export const invoicesOf = storeFamily((companyId: string) =>
  createLocalStore<Invoice[]>({
    key: `casier.factures.v1.${companyId}`,
    initial: [],
    seed: () => demoInvoices(new Date()),
    // Les documents enregistrés avant un changement de forme sont remis à la forme actuelle.
    parse: (stored) =>
      Array.isArray(stored)
        ? (stored as Invoice[]).map((i) => ({
            ...i,
            content: i.content && documentFrom(i.content, invoiceConditionsFrom),
            creditContent: i.creditContent && documentFrom(i.creditContent, creditConditionsFrom),
          }))
        : [],
  }),
);
