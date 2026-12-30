/* Données bancaires d'une entreprise et leurs changements (fonctions pures, appelées par application/). */

import type { BankAccount, BankConnection } from "./bank";
import type { SupplierIban } from "./iban";
import { PAYMENT_MEANS, type PaymentMeans } from "./payment";
import { round2, type Transaction, type TransactionMatch } from "./transaction";

export interface BankSettings {
  /** Compte proposé d'abord pour payer une facture. */
  defaultAccountId?: string;
  /** Moyens proposés à la déclaration d'un paiement. */
  means: PaymentMeans[];
  /** Rapprocher automatiquement un paiement fait depuis une facture. */
  autoMatch: boolean;
}

export const DEFAULT_SETTINGS: BankSettings = { means: [...PAYMENT_MEANS], autoMatch: true };

export interface BanqueState {
  connections: BankConnection[];
  accounts: BankAccount[];
  transactions: Transaction[];
  ibans: SupplierIban[];
  settings: BankSettings;
}

export const EMPTY_STATE: BanqueState = {
  connections: [],
  accounts: [],
  transactions: [],
  ibans: [],
  settings: DEFAULT_SETTINGS,
};

export const accountsOf = (s: BanqueState, connectionId: string) =>
  s.accounts.filter((a) => a.connectionId === connectionId);

/** Ajoute une connexion et ses comptes (avec leurs transactions récentes). */
export function addConnection(
  s: BanqueState,
  connection: BankConnection,
  accounts: BankAccount[],
  transactions: Transaction[],
): BanqueState {
  return {
    ...s,
    connections: [...s.connections, connection],
    accounts: [...s.accounts, ...accounts],
    transactions: [...s.transactions, ...transactions],
  };
}

/** Retire une connexion, ses comptes et leurs transactions. */
export function removeConnection(s: BanqueState, connectionId: string): BanqueState {
  const gone = new Set(accountsOf(s, connectionId).map((a) => a.id));
  return {
    ...s,
    connections: s.connections.filter((c) => c.id !== connectionId),
    accounts: s.accounts.filter((a) => !gone.has(a.id)),
    transactions: s.transactions.filter((t) => !gone.has(t.accountId)),
    settings: gone.has(s.settings.defaultAccountId ?? "") ? { ...s.settings, defaultAccountId: undefined } : s.settings,
  };
}

export const patchConnection = (s: BanqueState, id: string, patch: Partial<BankConnection>): BanqueState => ({
  ...s,
  connections: s.connections.map((c) => (c.id === id ? { ...c, ...patch } : c)),
});

/** Nouvelle transaction (paiement sortant…) : le solde du compte suit. */
export function addTransaction(s: BanqueState, t: Transaction): BanqueState {
  return {
    ...s,
    transactions: [...s.transactions, t],
    accounts: s.accounts.map((a) => (a.id === t.accountId ? { ...a, balance: round2(a.balance + t.amount) } : a)),
  };
}

export const patchTransaction = (
  s: BanqueState,
  id: string,
  patch: { match?: TransactionMatch | null; note?: string },
): BanqueState => ({
  ...s,
  transactions: s.transactions.map((t) => {
    if (t.id !== id) return t;
    const next = { ...t };
    if (patch.match === null) delete next.match;
    else if (patch.match) next.match = patch.match;
    if (patch.note !== undefined) {
      const note = patch.note.trim();
      if (note) next.note = note;
      else delete next.note;
    }
    return next;
  }),
});
