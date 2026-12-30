import { createLocalStore, storeFamily } from "@casier/core/store";

import { type CashJournalState, EMPTY_CASH_JOURNAL, entryKey } from "../domain/cash-journal";
import { demoCashJournal } from "./demo-data";

/**
 * Détecte les anciens jeux de démo devenus incohérents avec le verrouillage séquentiel
 * (J en cours alors que J+1 est clôturée) ou sans report exact du solde compté de la veille.
 */
function isOutdatedDemo(state: CashJournalState): boolean {
  const e1 = state.entries[entryKey("caisse-1", "2026-12-01")];
  const e2 = state.entries[entryKey("caisse-1", "2026-12-02")];
  const e3 = state.entries[entryKey("caisse-2", "2026-12-03")];
  // Ancienne démo où le 01/12 était en cours alors que le 02/12 ou le 03/12 était clôturé.
  if (e1?.status === "open" && (e2?.status === "closed" || e3?.status === "closed")) return true;
  // Ancienne démo où le 02/12 (Caisse 1) ne reportait pas le solde réel compté du 01/12 (315,00 €).
  if (
    e1?.status === "closed" &&
    e1.countedCashCents === 31500 &&
    e2?.status === "closed" &&
    e2.openingBalanceCents === 12000
  ) {
    return true;
  }
  return false;
}

/** Store navigateur du journal de caisse, isolé par entreprise (ADR 0003). */
export const cashJournalOf = storeFamily((companyId: string) =>
  createLocalStore<CashJournalState>({
    key: `casier.journal-caisse.v1.${companyId}`,
    initial: EMPTY_CASH_JOURNAL,
    seed: () => demoCashJournal(),
    parse: (stored) => {
      if (!stored || typeof stored !== "object") return EMPTY_CASH_JOURNAL;
      const s = stored as Partial<CashJournalState>;
      const parsed: CashJournalState = {
        registers: Array.isArray(s.registers) ? s.registers : [],
        categories: Array.isArray(s.categories) ? s.categories : [],
        paymentMethods: Array.isArray(s.paymentMethods) ? s.paymentMethods : [],
        entries: s.entries && typeof s.entries === "object" ? s.entries : {},
      };
      return isOutdatedDemo(parsed) ? demoCashJournal() : parsed;
    },
  }),
);
