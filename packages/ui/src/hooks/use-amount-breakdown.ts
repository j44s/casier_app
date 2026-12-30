"use client";

import { useMemo } from "react";

import { type AmountBreakdown, completeAmounts } from "@casier/core/amount";

/**
 * TTC, TVA et HT complétés à partir de ce qui est saisi : deux montants suffisent, le troisième est déduit
 * (TTC = HT + TVA). Recalculé seulement quand une saisie change. Règles et cas limites : `completeAmounts` de
 * `@casier/core/amount` (utilisable aussi hors de React, côté serveur par exemple).
 *
 * ```tsx
 * const totals = useAmountBreakdown({ gross: draft.amount, vat: draft.vatAmount, net: draft.netAmount });
 * totals.computed; // "vat" si TTC et HT sont saisis → totals.vat vaut TTC − HT
 * totals.error; // "mismatch" si les trois sont saisis et HT + TVA ≠ TTC
 * ```
 */
export function useAmountBreakdown({ gross, vat, net }: Partial<AmountBreakdown<string | null>>) {
  return useMemo(() => completeAmounts({ gross, vat, net }), [gross, vat, net]);
}
