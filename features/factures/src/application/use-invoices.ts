"use client";

import { useMemo } from "react";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { localDay } from "@casier/core/dates";
import { useStore } from "@casier/ui/hooks/use-store";

import { type Invoice, markPaid } from "../domain/invoice";
import { invoicesOf } from "../infrastructure/invoices-repository";

/** Factures de vente de l'entreprise ouverte, et les changements d'état. */
export function useInvoices() {
  const company = useCurrentCompany();
  const store = invoicesOf(company.id);
  const invoices = useStore(store);

  return useMemo(() => {
    const patch = (ids: readonly string[], change: (i: Invoice) => Invoice) =>
      store.set((list) => list.map((i) => (ids.includes(i.id) ? change(i) : i)));
    return {
      invoices,
      markSent: (id: string) => patch([id], (i) => ({ ...i, sentAt: new Date().toISOString() })),
      /** Encaisse les factures à encaisser parmi `ids` (les autres ne changent pas). */
      markPaid: (ids: readonly string[]) => patch(ids, (i) => markPaid(i, localDay(new Date()))),
      markRefused: (id: string) => patch([id], (i) => (i.status === "pending" ? { ...i, status: "refused" } : i)),
      /** Crée ou remplace une facture ou un avoir (générateur : brouillon ou document généré). */
      save: (invoice: Invoice) =>
        store.set((list) =>
          list.some((i) => i.id === invoice.id)
            ? list.map((i) => (i.id === invoice.id ? invoice : i))
            : [...list, invoice],
        ),
      remove: (id: string) => store.set((list) => list.filter((i) => i.id !== id)),
      /** Remet une facture supprimée (bouton « Annuler » du message). */
      restore: (invoice: Invoice) =>
        store.set((list) => (list.some((i) => i.id === invoice.id) ? list : [...list, invoice])),
    };
  }, [invoices, store]);
}
