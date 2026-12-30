/*
 * Données de démonstration : deux connexions (Demo bank, Revolut Business), cinq comptes et trois mois de
 * transactions, datées par rapport au jour de création (première visite).
 */
import { localDay } from "@casier/core/dates";

import type { BankAccount, BankConnection } from "../domain/bank";
import { DEFAULT_SETTINGS, type BanqueState } from "../domain/state";
import type { Category, Transaction, TransactionMeans } from "../domain/transaction";

type Template = {
  day: number;
  label: string;
  amount: number;
  means: TransactionMeans;
  category: Category;
  account?: "courant" | "carte" | "revolut" | "gbp";
  original?: { amount: number; currency: string };
  match?: string;
};

/** Mouvements d'un mois type (jour du mois, libellé brut de la banque). */
const MONTH: Template[] = [
  { day: 2, label: "PRLV SEPA URSSAF ILE DE FRANCE", amount: -1284, means: "prelevement", category: "impots" },
  { day: 3, label: "VIR SEPA RECU DE SARL BOULANGERIE MARTIN", amount: 3600, means: "virement", category: "client" },
  { day: 4, label: "PRLV SEPA EDF ENTREPRISES", amount: -142.37, means: "prelevement", category: "abonnement" },
  {
    day: 6,
    label: "PAIEMENT PAR CARTE 06 300 MAD COURS 0.09347 TOTAL I-OUAGAR",
    amount: -28.04,
    means: "carte",
    category: "carburant",
    account: "carte",
    original: { amount: 300, currency: "MAD" },
  },
  { day: 8, label: "PRLV SEPA ORANGE PRO", amount: -59.99, means: "prelevement", category: "abonnement" },
  {
    day: 9,
    label: "PAIEMENT PAR CARTE 09 73.6 MAD COURS 0.09402 MARJANE M.M G",
    amount: -6.92,
    means: "carte",
    category: "fournisseur",
    account: "carte",
    original: { amount: 73.6, currency: "MAD" },
  },
  { day: 11, label: "PAIEMENT PAR CARTE SNCF CONNECT", amount: -86.4, means: "carte", category: "transport" },
  {
    day: 12,
    label: "VIR SEPA A IMPRIMERIE DUVAL",
    amount: -375.48,
    means: "virement",
    category: "fournisseur",
    match: "Facture Imprimerie Duval FD-54872.pdf",
  },
  {
    day: 14,
    label: "PAIEMENT PAR CARTE AMAZON BUSINESS EU",
    amount: -149.9,
    means: "carte",
    category: "fournisseur",
    account: "revolut",
  },
  { day: 15, label: "VIR SEPA RECU DE SAS ATELIER MOREL", amount: 1980, means: "virement", category: "client" },
  {
    day: 22,
    label: "PAIEMENT PAR CARTE 22 61 MAD COURS 0.09361 MCDONALD S AGDAL ONCF",
    amount: -5.71,
    means: "carte",
    category: "restaurant",
    account: "carte",
    original: { amount: 61, currency: "MAD" },
  },
  {
    day: 25,
    label: "PAIEMENT PAR CARTE IDFS T2 G",
    amount: -194,
    means: "carte",
    category: "transport",
    account: "carte",
  },
  { day: 27, label: "VIR SEPA SALAIRES", amount: -8420, means: "virement", category: "salaires" },
  { day: 28, label: "FRAIS TENUE DE COMPTE", amount: -12.5, means: "frais", category: "banque" },
  {
    day: 18,
    label: "CARD PAYMENT PRET A MANGER LONDON",
    amount: -14.2,
    means: "carte",
    category: "restaurant",
    account: "gbp",
  },
  { day: 20, label: "VIR RECU HAWKINS DESIGN LTD", amount: 860, means: "virement", category: "client", account: "gbp" },
];

const ACCOUNTS: BankAccount[] = [
  {
    id: "acc-courant",
    connectionId: "conn-demo",
    name: "Compte courant",
    kind: "courant",
    currency: "EUR",
    balance: 18450.32,
    last4: "0189",
  },
  {
    id: "acc-epargne",
    connectionId: "conn-demo",
    name: "Livret entreprise",
    kind: "epargne",
    currency: "EUR",
    balance: 25000,
    last4: "4410",
  },
  {
    id: "acc-carte",
    connectionId: "conn-demo",
    name: "Carte Visa Business",
    kind: "carte",
    currency: "EUR",
    balance: -318.4,
    last4: "7989",
    debitAccountId: "acc-courant",
  },
  {
    id: "acc-revolut",
    connectionId: "conn-revolut",
    name: "Compte principal",
    kind: "courant",
    currency: "EUR",
    balance: 6240.1,
    last4: "7731",
  },
  {
    id: "acc-gbp",
    connectionId: "conn-revolut",
    name: "Pocket GBP",
    kind: "courant",
    currency: "GBP",
    balance: 1240.1,
    last4: "5520",
  },
];

const ACCOUNT_OF: Record<NonNullable<Template["account"]>, string> = {
  courant: "acc-courant",
  carte: "acc-carte",
  revolut: "acc-revolut",
  gbp: "acc-gbp",
};

export function demoState(now: Date): BanqueState {
  const today = localDay(now);
  const transactions: Transaction[] = [];
  for (let back = 0; back < 3; back++) {
    const month = new Date(now.getFullYear(), now.getMonth() - back, 1);
    for (const [i, t] of MONTH.entries()) {
      const date = localDay(new Date(month.getFullYear(), month.getMonth(), t.day));
      if (date > today) continue;
      transactions.push({
        id: `demo-${back}-${i}`,
        accountId: ACCOUNT_OF[t.account ?? "courant"],
        date,
        label: t.label,
        amount: t.amount,
        means: t.means,
        category: t.category,
        ...(t.original && { original: t.original }),
        // Seul le mois le plus ancien est déjà rapproché : le reste est « à justifier ».
        ...(t.match && back > 0 && { match: { name: t.match } }),
      });
    }
  }
  const synced = new Date(now.getTime() - 2 * 3600_000).toISOString();
  const connections: BankConnection[] = [
    { id: "conn-demo", bankId: "demo", sync: true, status: "synced", lastSync: synced },
    {
      id: "conn-revolut",
      bankId: "revolut",
      sync: true,
      status: "reconnect",
      lastSync: new Date(now.getTime() - 9 * 86400_000).toISOString(),
    },
  ];
  return {
    connections,
    accounts: ACCOUNTS,
    transactions,
    ibans: [
      {
        id: "iban-duval",
        party: "Imprimerie Duval",
        iban: "FR7630006000011234567890189",
        addedAt: synced,
      },
    ],
    settings: { ...DEFAULT_SETTINGS, defaultAccountId: "acc-courant" },
  };
}

/** Comptes apportés par une nouvelle connexion (agrégateur simulé). */
export function demoAccountsFor(connectionId: string, seed: number): BankAccount[] {
  const last4 = String(1000 + (seed % 9000));
  return [
    {
      id: `${connectionId}-courant`,
      connectionId,
      name: "Compte courant",
      kind: "courant",
      currency: "EUR",
      balance: 2000 + (seed % 9000),
      last4,
    },
  ];
}
