"use client";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { useStore } from "@casier/ui/hooks/use-store";

import { purchaseInvoicesOf } from "../infrastructure/purchase-invoices-repository";

/** Factures fournisseurs de l'entreprise ouverte (lecture seule pour l'instant : voir README, « Migration »). */
export function usePurchaseInvoices() {
  const company = useCurrentCompany();
  return useStore(purchaseInvoicesOf(company.id));
}
