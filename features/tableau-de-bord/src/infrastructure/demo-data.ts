import { localDay } from "@casier/core/dates";

import { EXPENSE_CATEGORIES, PAYMENT_DELAYS, type Dashboard, type Month } from "../domain/dashboard";

/*
 * Maquette : chiffres fictifs, stables pour une entreprise donnée (tirés de son identifiant).
 * Dans le produit, ils viendraient du dossier tenu par le cabinet.
 */

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
function rng(seed: string) {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761), 1779033703) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLIENTS = [
  "Atelier Brun",
  "Maison Girard",
  "SCI Les Tilleuls",
  "Boulangerie Petit",
  "Transports Roux",
  "Studio Lune",
];

/** Tableau de bord fictif d'une entreprise ; mois et dates relatifs à `now`. */
export function dashboardFor(companyId: string, now = new Date()): Dashboard {
  const r = rng(companyId);
  const base = 18_000 + Math.round(r() * 60_000);
  let cash = Math.round(base * (0.6 + r()));
  const months: Month[] = Array.from({ length: 24 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 23 + i, 1);
    const season = 1 + 0.2 * Math.sin(((d.getMonth() - 2) / 12) * Math.PI * 2);
    const growth = 1 + i * 0.008;
    const revenue = Math.round(base * season * growth * (0.85 + r() * 0.3));
    const expenses = Math.round(revenue * (0.68 + r() * 0.34));
    cash = Math.max(2_000, cash + Math.round((revenue - expenses) * (0.6 + r() * 0.6)) - Math.round(base * 0.04));
    return {
      month: localDay(d).slice(0, 7),
      revenue,
      expenses,
      cash,
      lastYearResult: 0,
    };
  });
  for (let i = 12; i < 24; i++) months[i]!.lastYearResult = months[i - 12]!.revenue - months[i - 12]!.expenses;

  const totalExpenses = months.slice(12).reduce((s, m) => s + m.expenses, 0);
  const weights = [0.34 + r() * 0.1, 0.26 + r() * 0.08, 0.1, 0.08 + r() * 0.06, 0.05, 0.06];
  const wSum = weights.reduce((a, b) => a + b, 0);
  const expenseBreakdown = EXPENSE_CATEGORIES.map((id, i) => ({
    id,
    value: Math.round((totalExpenses * weights[i]!) / wSum),
  }));

  const topClients = CLIENTS.map((id) => ({ id, value: Math.round(base * (0.4 + r() * 2.2)) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  // Même ordre que PAYMENT_DELAYS : de moins de 30 jours à plus de 90 jours.
  const ranges: [number, number][] = [
    [20, 25],
    [10, 15],
    [3, 8],
    [1, 4],
  ];
  const paymentDelays = PAYMENT_DELAYS.map((id, i) => ({
    id,
    value: ranges[i]![0] + Math.round(r() * ranges[i]![1]),
  }));

  // Heatmap : semaines complètes (lundi → dimanche), jusqu'à aujourd'hui ; peu d'activité le week-end.
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 51 * 7);
  const uploads = Array.from({ length: 52 * 7 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const future = d > now;
    const burst = d.getDate() <= 5 ? 2 : 1; // début de mois : envoi des pièces au cabinet
    return {
      day: localDay(d),
      count: future ? -1 : weekend ? (r() > 0.85 ? 1 : 0) : Math.floor(r() * r() * 9 * burst),
    };
  });

  return {
    months,
    expenseBreakdown,
    topClients,
    paymentDelays,
    uploads,
    bookkeeping: Math.round(70 + r() * 28),
    lastUpdate: localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)),
  };
}
