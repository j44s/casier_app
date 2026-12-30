"use client";

import { useMemo } from "react";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { useStore } from "@casier/ui/hooks/use-store";

import {
  type CashDayEntry,
  type CashRegister,
  createEmptyEntry,
  entryKey,
  type PaymentMethodConfig,
  type ProductCategory,
} from "../domain/cash-journal";
import { cashJournalOf } from "../infrastructure/cash-journal-repository";

/** État et opérations du journal de caisse de l'entreprise courante. */
export function useCashJournal() {
  const company = useCurrentCompany();
  const store = cashJournalOf(company.id);
  const state = useStore(store);

  return useMemo(
    () => ({
      state,
      /* ---------- caisses ---------- */
      addRegister: (draft: Omit<CashRegister, "id">) => {
        const register: CashRegister = { id: crypto.randomUUID(), ...draft };
        store.set((prev) => ({ ...prev, registers: [...prev.registers, register] }));
        return register;
      },
      updateRegister: (id: string, draft: Omit<CashRegister, "id">) =>
        store.set((prev) => ({
          ...prev,
          registers: prev.registers.map((r) => (r.id === id ? { id, ...draft } : r)),
        })),
      removeRegister: (id: string) =>
        store.set((prev) => ({
          ...prev,
          registers: prev.registers.filter((r) => r.id !== id),
        })),
      restoreRegister: (register: CashRegister) =>
        store.set((prev) =>
          prev.registers.some((r) => r.id === register.id)
            ? prev
            : { ...prev, registers: [...prev.registers, register] },
        ),

      /* ---------- catégories ---------- */
      addCategory: (draft: Omit<ProductCategory, "id">) => {
        const category: ProductCategory = { id: crypto.randomUUID(), ...draft };
        store.set((prev) => ({ ...prev, categories: [...prev.categories, category] }));
        return category;
      },
      updateCategory: (id: string, draft: Omit<ProductCategory, "id">) =>
        store.set((prev) => ({
          ...prev,
          categories: prev.categories.map((c) => (c.id === id ? { id, ...draft } : c)),
        })),
      removeCategory: (id: string) =>
        store.set((prev) => ({
          ...prev,
          categories: prev.categories.filter((c) => c.id !== id),
        })),
      restoreCategory: (category: ProductCategory) =>
        store.set((prev) =>
          prev.categories.some((c) => c.id === category.id)
            ? prev
            : { ...prev, categories: [...prev.categories, category] },
        ),

      /* ---------- moyens de paiement ---------- */
      addPaymentMethod: (draft: Omit<PaymentMethodConfig, "id">) => {
        const method: PaymentMethodConfig = { id: crypto.randomUUID(), ...draft };
        store.set((prev) => ({ ...prev, paymentMethods: [...prev.paymentMethods, method] }));
        return method;
      },
      updatePaymentMethod: (id: string, draft: Omit<PaymentMethodConfig, "id">) =>
        store.set((prev) => ({
          ...prev,
          paymentMethods: prev.paymentMethods.map((m) => (m.id === id ? { id, ...draft } : m)),
        })),
      removePaymentMethod: (id: string) =>
        store.set((prev) => ({
          ...prev,
          paymentMethods: prev.paymentMethods.filter((m) => m.id !== id),
        })),
      restorePaymentMethod: (method: PaymentMethodConfig) =>
        store.set((prev) =>
          prev.paymentMethods.some((m) => m.id === method.id)
            ? prev
            : { ...prev, paymentMethods: [...prev.paymentMethods, method] },
        ),

      /* ---------- saisies journalières ---------- */
      saveEntry: (entry: CashDayEntry) =>
        store.set((prev) => ({
          ...prev,
          entries: {
            ...prev.entries,
            [entry.key]: { ...entry, updatedAt: new Date().toISOString() },
          },
        })),
      setDayClosedForRest: (registerId: string, date: string, rest: boolean) =>
        store.set((prev) => {
          const key = entryKey(registerId, date);
          const nowIso = new Date().toISOString();
          const current = prev.entries[key] ?? createEmptyEntry(registerId, date, nowIso);
          if (current.status === "closed") return prev;
          return {
            ...prev,
            entries: {
              ...prev.entries,
              [key]: { ...current, status: rest ? "rest" : "open", updatedAt: nowIso },
            },
          };
        }),
    }),
    [state, store],
  );
}
