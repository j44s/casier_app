import { formatEuros } from "@casier/core/amount";
import { intlLocale, type Locale } from "@casier/core/i18n";

/*
 * Chiffres du tableau de bord d'une entreprise : types et formats d'affichage.
 * Dans le produit, ils viendraient du dossier tenu par le cabinet (aujourd'hui : infrastructure/demo-data.ts).
 * Pas de texte : les mois sont des dates, les catégories des identifiants traduits par l'interface.
 */

export type Month = {
  /** Mois au format AAAA-MM (« 2026-12 ») ; l'interface l'affiche dans la langue de l'utilisateur. */
  month: string;
  revenue: number;
  expenses: number;
  /** Trésorerie en fin de mois. */
  cash: number;
  /** Résultat du même mois l'an dernier. */
  lastYearResult: number;
};

/** Postes de charges, dans l'ordre d'affichage. */
export const EXPENSE_CATEGORIES = ["purchases", "payroll", "rent", "subcontracting", "energy", "other"] as const;
type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

/** Délais de paiement des factures clients, par ordre croissant. */
export const PAYMENT_DELAYS = ["under30", "30to60", "60to90", "over90"] as const;
type PaymentDelay = (typeof PAYMENT_DELAYS)[number];

/** Part d'un total : `id` est un identifiant (poste, délai) ou un nom (client). */
type Share<K extends string = string> = { id: K; value: number };

export type Dashboard = {
  /** 24 derniers mois, du plus ancien au plus récent (12 affichés au plus, 12 de plus pour comparer). */
  months: Month[];
  expenseBreakdown: Share<ExpenseCategory>[];
  /** Principaux clients : `id` est le nom du client. */
  topClients: Share[];
  /** Factures clients par délai de paiement (ordre croissant). */
  paymentDelays: Share<PaymentDelay>[];
  /** Pièces déposées par jour, 52 dernières semaines (du plus ancien au plus récent). */
  uploads: { day: string; count: number }[];
  bookkeeping: number;
  lastUpdate: string;
};

/** « 12 345 € » : euros sans décimales. */
export const euros = (n: number, locale: Locale) => formatEuros(n, locale, { fractionDigits: 0 });

/** « 12,4 k€ » (« €12.4k » en anglais), pour les axes. */
export function compactEuros(n: number, locale: Locale) {
  const k = (Math.abs(n) / 1000).toLocaleString(intlLocale(locale), {
    maximumFractionDigits: Math.abs(n) < 10_000 ? 1 : 0,
  });
  const sign = n < 0 ? "-" : "";
  return locale === "fr" ? `${sign}${k} k€` : `${sign}€${k}k`;
}
