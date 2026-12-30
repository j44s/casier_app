"use client";

import { useMemo, useState } from "react";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { normalizeIban } from "@casier/core/iban";
import { useStore } from "@casier/ui/hooks/use-store";

import type { Bank } from "../domain/bank";
import type { SupplierIban } from "../domain/iban";
import * as state from "../domain/state";
import type { Transaction, TransactionMatch } from "../domain/transaction";
import { banqueOf, connectBank, syncConnection } from "../infrastructure/banque-repository";

/** Données bancaires de l'entreprise ouverte, et les actions dessus. */
export function useBanque() {
  const company = useCurrentCompany();
  const store = banqueOf(company.id);
  const data = useStore(store);
  // Connexions en cours de synchronisation (indicateur sur chaque banque).
  const [syncing, setSyncing] = useState<ReadonlySet<string>>(new Set());

  const actions = useMemo(() => {
    const sync = async (connectionId: string) => {
      setSyncing((s) => new Set(s).add(connectionId));
      try {
        const lastSync = await syncConnection();
        store.set((s) => state.patchConnection(s, connectionId, { lastSync, status: "synced" }));
      } finally {
        setSyncing((s) => {
          const next = new Set(s);
          next.delete(connectionId);
          return next;
        });
      }
    };
    return {
      /** Connexion par Bridge (simulée) ; renvoie l'id du premier compte apporté. */
      connect: async (bank: Bank) => {
        const { connection, accounts } = await connectBank(bank);
        store.set((s) => state.addConnection(s, connection, accounts, []));
        return accounts[0]?.id;
      },
      disconnect: (connectionId: string) => store.set((s) => state.removeConnection(s, connectionId)),
      setSync: (connectionId: string, sync: boolean) =>
        store.set((s) => state.patchConnection(s, connectionId, { sync })),
      sync,
      syncAll: () => Promise.all(store.get().connections.map((c) => sync(c.id))),
      setMatch: (id: string, match: TransactionMatch | null) =>
        store.set((s) => state.patchTransaction(s, id, { match })),
      setNote: (id: string, note: string) => store.set((s) => state.patchTransaction(s, id, { note })),
      addTransaction: (t: Transaction) => store.set((s) => state.addTransaction(s, t)),
      saveIban: (party: string, iban: string) => {
        const entry: SupplierIban = {
          id: crypto.randomUUID(),
          party: party.trim(),
          iban: normalizeIban(iban),
          addedAt: new Date().toISOString(),
        };
        store.set((s) => ({
          ...s,
          ibans: [...s.ibans.filter((i) => i.party.toLowerCase() !== entry.party.toLowerCase()), entry],
        }));
        return entry;
      },
      removeIban: (id: string) => store.set((s) => ({ ...s, ibans: s.ibans.filter((i) => i.id !== id) })),
      updateSettings: (patch: Partial<state.BankSettings>) =>
        store.set((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    };
  }, [store]);

  return { ...data, syncing, ...actions };
}
