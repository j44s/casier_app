"use client";

import { useMemo } from "react";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { useStore } from "@casier/ui/hooks/use-store";

import type { Quote } from "../domain/quote";
import { quotesOf } from "../infrastructure/quotes-repository";

/** Devis de l'entreprise ouverte, et les changements d'état. */
export function useQuotes() {
  const company = useCurrentCompany();
  const store = quotesOf(company.id);
  const quotes = useStore(store);

  return useMemo(() => {
    const patch = (id: string, change: Partial<Quote>) =>
      store.set((list) => list.map((q) => (q.id === id ? { ...q, ...change } : q)));
    return {
      quotes,
      markSent: (id: string) => patch(id, { sentAt: new Date().toISOString() }),
      answer: (id: string, status: "accepted" | "refused") => patch(id, { status }),
      /** Crée ou remplace un devis (générateur : brouillon enregistré ou devis généré). */
      save: (quote: Quote) =>
        store.set((list) =>
          list.some((q) => q.id === quote.id) ? list.map((q) => (q.id === quote.id ? quote : q)) : [...list, quote],
        ),
      remove: (id: string) => store.set((list) => list.filter((q) => q.id !== id)),
      /** Remet un devis supprimé (bouton « Annuler » du message). */
      restore: (quote: Quote) => store.set((list) => (list.some((q) => q.id === quote.id) ? list : [...list, quote])),
    };
  }, [quotes, store]);
}
