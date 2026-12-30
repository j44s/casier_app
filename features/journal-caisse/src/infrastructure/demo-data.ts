import { type CashJournalState, entryKey } from "../domain/cash-journal";

/**
 * Données de démonstration pour le journal de caisse : 2 caisses, 3 catégories, 3 moyens de paiement,
 * et saisies cohérentes sur décembre 2026 :
 * - 01/12 : les deux caisses sont clôturées (journée finalisée, débloque le 02/12) ;
 * - 02/12 : Caisse 1 clôturée et Caisse comptoir en cours (solde d'ouverture = solde compté de la veille) ;
 * - 03/12 et suivants : verrouillés tant que le 02/12 n'est pas clôturé.
 */
export function demoCashJournal(): CashJournalState {
  const now = "2026-12-21T09:00:00.000Z";
  const registerId = "caisse-1";
  const secondRegisterId = "caisse-2";
  return {
    registers: [
      { id: registerId, name: "Caisse 1", accountingCode: "531000", journalCode: "CAI" },
      { id: secondRegisterId, name: "Caisse comptoir", accountingCode: "531001", journalCode: "CAI2" },
    ],
    categories: [
      {
        id: "cat-1",
        name: "Produit 1",
        vatRate: "v20",
        goodsType: "biens",
        accountingCode: "707100",
        analyticCode: "",
      },
      {
        id: "cat-2",
        name: "Prestations",
        vatRate: "v20",
        goodsType: "services",
        accountingCode: "706000",
        analyticCode: "SRV",
      },
      {
        id: "cat-3",
        name: "Ventes taux réduit",
        vatRate: "v5_5",
        goodsType: "biens",
        accountingCode: "707200",
        analyticCode: "",
      },
    ],
    paymentMethods: [
      { id: "pm-especes", name: "Espèces", kind: "especes", accountingCode: "531000", journalCode: "CAI" },
      { id: "pm-cb", name: "Cartes bancaires", kind: "carte", accountingCode: "511500", journalCode: "BQ" },
      { id: "pm-cheque", name: "Chèques", kind: "cheque", accountingCode: "511200", journalCode: "BQ" },
    ],
    entries: {
      [entryKey(registerId, "2026-12-01")]: {
        key: entryKey(registerId, "2026-12-01"),
        registerId,
        date: "2026-12-01",
        status: "closed",
        openingBalanceCents: 15000,
        sales: {
          "cat-1": { quantity: 14, amountCents: 42000 },
          "cat-2": { quantity: 3, amountCents: 18000 },
        },
        payments: {
          "pm-especes": 16500,
          "pm-cb": 43500,
        },
        cashOuts: {},
        cashIns: {},
        countedCashCents: 31500,
        closedAt: "2026-12-01T19:15:00.000Z",
        updatedAt: "2026-12-01T19:15:00.000Z",
      },
      [entryKey(secondRegisterId, "2026-12-01")]: {
        key: entryKey(secondRegisterId, "2026-12-01"),
        registerId: secondRegisterId,
        date: "2026-12-01",
        status: "closed",
        openingBalanceCents: 10000,
        sales: {
          "cat-1": { quantity: 8, amountCents: 24000 },
          "cat-3": { quantity: 5, amountCents: 7500 },
        },
        payments: {
          "pm-especes": 9500,
          "pm-cb": 22000,
        },
        cashOuts: {},
        cashIns: {},
        countedCashCents: 19500,
        closedAt: "2026-12-01T18:45:00.000Z",
        updatedAt: "2026-12-01T18:45:00.000Z",
      },
      [entryKey(registerId, "2026-12-02")]: {
        key: entryKey(registerId, "2026-12-02"),
        registerId,
        date: "2026-12-02",
        status: "closed",
        // Report exact du solde réel compté du 01/12 (315,00 €).
        openingBalanceCents: 31500,
        sales: {
          "cat-1": { quantity: 6, amountCents: 18000 },
          "cat-2": { quantity: 2, amountCents: 10000 },
        },
        payments: {
          "pm-especes": 10000,
          "pm-cb": 18000,
        },
        cashOuts: {},
        cashIns: {},
        countedCashCents: 41500,
        closedAt: "2026-12-02T19:00:00.000Z",
        updatedAt: "2026-12-02T19:00:00.000Z",
      },
      [entryKey(secondRegisterId, "2026-12-02")]: {
        key: entryKey(secondRegisterId, "2026-12-02"),
        registerId: secondRegisterId,
        date: "2026-12-02",
        status: "open",
        // Report exact du solde réel compté du 01/12 (195,00 €).
        openingBalanceCents: 19500,
        sales: {},
        payments: {},
        cashOuts: {},
        cashIns: {},
        countedCashCents: null,
        updatedAt: now,
      },
    },
  };
}
