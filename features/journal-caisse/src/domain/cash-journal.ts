/**
 * Journal de caisse (Z de caisse) : types, taux de TVA, mouvements d'espèces, dénominations EUR,
 * calculs de synthèse et validations. Pur : ni React, ni navigateur, ni Node.
 * Tous les montants sont en **centimes** (entiers).
 */

export const GOODS_TYPES = ["biens", "services"] as const;
export type GoodsType = (typeof GOODS_TYPES)[number];

/** Taux de TVA disponibles (liste fidèle au paramétrage), identifiés par clé sans point pour i18n. */
export const VAT_RATES = [
  { id: "v20", percent: 20, label: "20 %" },
  { id: "v10", percent: 10, label: "10 %" },
  { id: "v5_5", percent: 5.5, label: "5,5 %" },
  { id: "v2_1", percent: 2.1, label: "2,1 %" },
  { id: "v0", percent: 0, label: "0 %" },
  { id: "v20_6", percent: 20.6, label: "20,6 %" },
  { id: "v19_6", percent: 19.6, label: "19,6 %" },
  { id: "v13", percent: 13, label: "13 %" },
  { id: "v9_6", percent: 9.6, label: "9,6 %" },
  { id: "v9_2", percent: 9.2, label: "9,2 %" },
  { id: "v8_5", percent: 8.5, label: "8,5 %" },
  { id: "v7", percent: 7, label: "7 %" },
  { id: "v1_75", percent: 1.75, label: "1,75 %" },
  { id: "v1_05", percent: 1.05, label: "1,05 %" },
  { id: "v0_9", percent: 0.9, label: "0,9 %" },
] as const;
export type VatRateId = (typeof VAT_RATES)[number]["id"];

export const vatLabel = (id: VatRateId) => VAT_RATES.find((v) => v.id === id)?.label ?? id;

export const PAYMENT_METHOD_KINDS = ["especes", "carte", "cheque", "virement", "autre"] as const;
export type PaymentMethodKind = (typeof PAYMENT_METHOD_KINDS)[number];

export type CashRegister = {
  id: string;
  name: string;
  accountingCode: string;
  journalCode: string;
};

export type ProductCategory = {
  id: string;
  name: string;
  vatRate: VatRateId;
  goodsType: GoodsType;
  accountingCode: string;
  analyticCode: string;
};

export type PaymentMethodConfig = {
  id: string;
  name: string;
  kind: PaymentMethodKind;
  accountingCode: string;
  journalCode: string;
};

/** Mouvements de sorties d'espèces du tiroir physique. */
export const CASH_OUT_TYPES = [
  { id: "bankDeposit", noteAllowed: false },
  { id: "supplierPayment", noteAllowed: true },
  { id: "depositRefund", noteAllowed: false },
  { id: "tipOut", noteAllowed: false },
  { id: "personalWithdrawal", noteAllowed: true },
] as const;
export type CashOutType = (typeof CASH_OUT_TYPES)[number]["id"];

/** Mouvements d'entrées d'espèces dans le tiroir physique. */
export const CASH_IN_TYPES = [
  { id: "cashContribution", noteAllowed: false },
  { id: "supplierRefund", noteAllowed: true },
  { id: "tipIn", noteAllowed: false },
  { id: "otherIn", noteAllowed: true },
] as const;
export type CashInType = (typeof CASH_IN_TYPES)[number]["id"];

type MovementLine = {
  amountCents: number;
  note?: string;
};

type SaleLine = {
  quantity: number;
  amountCents: number;
};

export type DayStatus = "open" | "closed" | "rest";

export type CashDayEntry = {
  /** Clé unique `<registerId>::<YYYY-MM-DD>`. */
  key: string;
  registerId: string;
  /** Date ISO `YYYY-MM-DD`. */
  date: string;
  status: DayStatus;
  /** Solde d'ouverture validé (`null` tant que la modale initiale n'a pas été validée). */
  openingBalanceCents: number | null;
  /** Ventes par `categoryId`. */
  sales: Record<string, SaleLine>;
  /** Encaissements par `paymentMethodId` (centimes). */
  payments: Record<string, number>;
  /** Sorties d'espèces par `CashOutType`. */
  cashOuts: Partial<Record<CashOutType, MovementLine>>;
  /** Entrées d'espèces par `CashInType`. */
  cashIns: Partial<Record<CashInType, MovementLine>>;
  /** Solde réel compté dans le tiroir (`null` si non encore saisi). */
  countedCashCents: number | null;
  closedAt?: string;
  updatedAt: string;
};

export type CashJournalState = {
  registers: CashRegister[];
  categories: ProductCategory[];
  paymentMethods: PaymentMethodConfig[];
  entries: Record<string, CashDayEntry>;
};

export const EMPTY_CASH_JOURNAL: CashJournalState = {
  registers: [],
  categories: [],
  paymentMethods: [],
  entries: {},
};

export const entryKey = (registerId: string, date: string) => `${registerId}::${date}`;

export function createEmptyEntry(registerId: string, date: string, nowIso: string): CashDayEntry {
  return {
    key: entryKey(registerId, date),
    registerId,
    date,
    status: "open",
    openingBalanceCents: null,
    sales: {},
    payments: {},
    cashOuts: {},
    cashIns: {},
    countedCashCents: null,
    updatedAt: nowIso,
  };
}

/** Dénominations en euros (en centimes) pour le compteur de billets et pièces. */
export const EUR_BILLS = [50000, 20000, 10000, 5000, 2000, 1000, 500] as const;
export const EUR_COINS = [200, 100, 50, 20, 10, 5, 2, 1] as const;

export function countDenominationsCents(counts: Record<number, number>): number {
  let total = 0;
  for (const [value, qty] of Object.entries(counts)) {
    const v = Number(value);
    const q = Math.max(0, Math.floor(Number(qty) || 0));
    if (Number.isFinite(v)) total += v * q;
  }
  return total;
}

/* ---------- calculs de synthèse ---------- */

export const salesTotalCents = (entry: CashDayEntry, categories: readonly ProductCategory[]): number =>
  categories.reduce((sum, c) => sum + (entry.sales[c.id]?.amountCents ?? 0), 0);

export const paymentsTotalCents = (entry: CashDayEntry, methods: readonly PaymentMethodConfig[]): number =>
  methods.reduce((sum, m) => sum + (entry.payments[m.id] ?? 0), 0);

export const cashPaymentsCents = (entry: CashDayEntry, methods: readonly PaymentMethodConfig[]): number =>
  methods.filter((m) => m.kind === "especes").reduce((sum, m) => sum + (entry.payments[m.id] ?? 0), 0);

export const cashOutsTotalCents = (entry: CashDayEntry): number =>
  CASH_OUT_TYPES.reduce((sum, t) => sum + (entry.cashOuts[t.id]?.amountCents ?? 0), 0);

export const cashInsTotalCents = (entry: CashDayEntry): number =>
  CASH_IN_TYPES.reduce((sum, t) => sum + (entry.cashIns[t.id]?.amountCents ?? 0), 0);

/** Solde théorique = Solde d'ouverture + Espèces saisies + Entrées - Sorties. */
export const theoreticalCashCents = (entry: CashDayEntry, methods: readonly PaymentMethodConfig[]): number =>
  (entry.openingBalanceCents ?? 0) +
  cashPaymentsCents(entry, methods) +
  cashInsTotalCents(entry) -
  cashOutsTotalCents(entry);

/** Écart entre le solde réel compté et le solde théorique (`null` si non encore compté). */
export const cashVarianceCents = (entry: CashDayEntry, methods: readonly PaymentMethodConfig[]): number | null =>
  entry.countedCashCents === null ? null : entry.countedCashCents - theoreticalCashCents(entry, methods);

/** Total TTC mensuel d'une caisse (`YYYY-MM`). */
export function monthTotalCents(
  state: CashJournalState,
  registerId: string,
  year: number,
  monthZeroBased: number,
): number {
  const prefix = `${year}-${String(monthZeroBased + 1).padStart(2, "0")}-`;
  return Object.values(state.entries)
    .filter((e) => e.registerId === registerId && e.date.startsWith(prefix) && e.status !== "rest")
    .reduce((sum, e) => sum + salesTotalCents(e, state.categories), 0);
}

type ClosingBlocker = "missingCountedCash" | "unbalanced" | "missingOpening";

/** Étapes manquantes avant de pouvoir clôturer la journée. */
export function closingBlockers(
  entry: CashDayEntry,
  categories: readonly ProductCategory[],
  methods: readonly PaymentMethodConfig[],
): ClosingBlocker[] {
  if (entry.status === "rest" || entry.status === "closed") return [];
  const blockers: ClosingBlocker[] = [];
  if (entry.openingBalanceCents === null) blockers.push("missingOpening");
  if (entry.countedCashCents === null) blockers.push("missingCountedCash");
  if (salesTotalCents(entry, categories) !== paymentsTotalCents(entry, methods)) blockers.push("unbalanced");
  return blockers;
}

/* ---------- calendrier mensuel ---------- */

type CalendarCell = {
  date: string;
  day: number;
};

/** Retourne les cellules (avec `null` pour le décalage lundi → dimanche) d'un mois. */
function monthGrid(year: number, monthZeroBased: number): (CalendarCell | null)[] {
  const first = new Date(Date.UTC(year, monthZeroBased, 1));
  const daysInMonth = new Date(Date.UTC(year, monthZeroBased + 1, 0)).getUTCDate();
  // `getUTCDay()` : 0 = dimanche … 6 = samedi → décalage lundi = 0 … dimanche = 6.
  const leading = (first.getUTCDay() + 6) % 7;
  const cells: (CalendarCell | null)[] = Array.from({ length: leading }, () => null);
  const ym = `${year}-${String(monthZeroBased + 1).padStart(2, "0")}`;
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: `${ym}-${String(d).padStart(2, "0")}`, day: d });
  }
  return cells;
}

/* ---------- validations de paramétrage ---------- */

export const isRegisterValid = (r: Pick<CashRegister, "name" | "accountingCode">) =>
  Boolean(r.name.trim() && r.accountingCode.trim());

export const isCategoryValid = (c: Pick<ProductCategory, "name" | "accountingCode">) =>
  Boolean(c.name.trim() && c.accountingCode.trim());

export const isPaymentMethodValid = (m: Pick<PaymentMethodConfig, "name" | "accountingCode">) =>
  Boolean(m.name.trim() && m.accountingCode.trim());

export type SetupRequirement = "register" | "category" | "cashPayment" | "cardPayment";

type SetupStatus = {
  complete: boolean;
  checks: { id: SetupRequirement; ok: boolean }[];
};

/**
 * Le calendrier (et la saisie) ne sont disponibles que si le paramétrage minimal est validé :
 * au moins une caisse valide, une catégorie de produit valide, un moyen de paiement « Espèces » valide
 * et un moyen de paiement « Carte bancaire » valide.
 */
export function setupStatus(state: CashJournalState): SetupStatus {
  const checks: { id: SetupRequirement; ok: boolean }[] = [
    { id: "register", ok: state.registers.some(isRegisterValid) },
    { id: "category", ok: state.categories.some(isCategoryValid) },
    { id: "cashPayment", ok: state.paymentMethods.some((m) => m.kind === "especes" && isPaymentMethodValid(m)) },
    { id: "cardPayment", ok: state.paymentMethods.some((m) => m.kind === "carte" && isPaymentMethodValid(m)) },
  ];
  return { complete: checks.every((c) => c.ok), checks };
}

/** Statut agrégé d'une journée sur l'ensemble des caisses configurées. */
function dayAggregateStatus(state: CashJournalState, date: string): DayStatus | null {
  if (state.registers.length === 0) return null;
  const statuses = state.registers.map((r) => state.entries[entryKey(r.id, date)]?.status ?? null);
  if (statuses.every((s) => s === "rest")) return "rest";
  const nonRest = statuses.filter((s) => s !== "rest");
  if (nonRest.length > 0 && nonRest.every((s) => s === "closed")) return "closed";
  if (statuses.some((s) => s === "open")) return "open";
  return null;
}

type DayStatusCounts = {
  total: number;
  closed: number;
  open: number;
  rest: number;
  missing: number;
};

/** Décompte des caisses par état pour une journée donnée (clôturées, en cours, fermeture, à saisir). */
function dayStatusCounts(state: CashJournalState, date: string): DayStatusCounts {
  let closed = 0;
  let open = 0;
  let rest = 0;
  let missing = 0;
  for (const r of state.registers) {
    const status = state.entries[entryKey(r.id, date)]?.status ?? null;
    if (status === "closed") closed++;
    else if (status === "open") open++;
    else if (status === "rest") rest++;
    else missing++;
  }
  return { total: state.registers.length, closed, open, rest, missing };
}

type DayRecapTotals = {
  salesTotalCents: number;
  paymentsTotalCents: number;
  openingTotalCents: number;
  theoreticalTotalCents: number;
  countedTotalCents: number | null;
  varianceTotalCents: number | null;
  byCategory: Record<string, { quantity: number; amountCents: number }>;
  byPaymentMethod: Record<string, number>;
};

/** Cumuls journaliers consolidés sur toutes les caisses (hors journées de fermeture). */
export function dayRecapTotals(state: CashJournalState, date: string): DayRecapTotals {
  let salesTotal = 0;
  let paymentsTotal = 0;
  let openingTotal = 0;
  let theoreticalTotal = 0;
  let countedSum = 0;
  let countedCount = 0;
  let activeEntries = 0;
  const byCategory: Record<string, { quantity: number; amountCents: number }> = {};
  const byPaymentMethod: Record<string, number> = {};

  for (const r of state.registers) {
    const entry = state.entries[entryKey(r.id, date)];
    if (!entry || entry.status === "rest") continue;
    activeEntries++;
    salesTotal += salesTotalCents(entry, state.categories);
    paymentsTotal += paymentsTotalCents(entry, state.paymentMethods);
    openingTotal += entry.openingBalanceCents ?? 0;
    theoreticalTotal += theoreticalCashCents(entry, state.paymentMethods);
    if (entry.countedCashCents !== null) {
      countedSum += entry.countedCashCents;
      countedCount++;
    }
    for (const c of state.categories) {
      const line = entry.sales[c.id];
      if (!line) continue;
      const prev = byCategory[c.id] ?? { quantity: 0, amountCents: 0 };
      byCategory[c.id] = { quantity: prev.quantity + line.quantity, amountCents: prev.amountCents + line.amountCents };
    }
    for (const m of state.paymentMethods) {
      const amount = entry.payments[m.id] ?? 0;
      if (amount > 0) byPaymentMethod[m.id] = (byPaymentMethod[m.id] ?? 0) + amount;
    }
  }

  const hasAllCounted = activeEntries > 0 && countedCount === activeEntries;
  return {
    salesTotalCents: salesTotal,
    paymentsTotalCents: paymentsTotal,
    openingTotalCents: openingTotal,
    theoreticalTotalCents: theoreticalTotal,
    countedTotalCents: hasAllCounted ? countedSum : null,
    varianceTotalCents: hasAllCounted ? countedSum - theoreticalTotal : null,
    byCategory,
    byPaymentMethod,
  };
}

/** Vérifie qu'une chaîne correspond bien à une date `YYYY-MM-DD`. */
export const isIsoDay = (value: string | null | undefined): value is string =>
  Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));

/** Date de la première journée clôturée parmi les caisses configurées (`null` si aucune clôture n'existe). */
export function firstClosedDate(state: CashJournalState): string | null {
  if (state.registers.length === 0) return null;
  const registerIds = new Set(state.registers.map((r) => r.id));
  let earliest: string | null = null;
  for (const entry of Object.values(state.entries)) {
    if (!registerIds.has(entry.registerId) || entry.status !== "closed" || !isIsoDay(entry.date)) continue;
    if (!earliest || entry.date < earliest) earliest = entry.date;
  }
  return earliest;
}

/** Ajoute `offsetDays` jours à une date ISO `YYYY-MM-DD` (calcul en UTC, sans effet d'heure d'été). */
function addIsoDays(date: string, offsetDays: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/** Retourne la date la plus ancienne enregistrée pour une caisse donnée (`null` si aucune saisie). */
function firstRegisterEntryDate(state: CashJournalState, registerId: string): string | null {
  let earliest: string | null = null;
  for (const entry of Object.values(state.entries)) {
    if (entry.registerId !== registerId || !isIsoDay(entry.date)) continue;
    if (!earliest || entry.date < earliest) earliest = entry.date;
  }
  return earliest;
}

/**
 * Vérifie si la saisie du jour `date` est bloquée pour une caisse donnée par un jour antérieur non finalisé
 * de cette même caisse. À partir de la première saisie de la caisse, chaque jour `J` doit être clôturé ou en
 * fermeture pour débloquer `J+1` et les jours suivants.
 */
export function registerBlockingDate(state: CashJournalState, registerId: string, date: string): string | null {
  const start = firstRegisterEntryDate(state, registerId);
  if (!start || !isIsoDay(date) || date <= start) return null;
  let cursor = start;
  while (cursor < date) {
    const status = state.entries[entryKey(registerId, cursor)]?.status;
    if (status !== "closed" && status !== "rest") return cursor;
    cursor = addIsoDays(cursor, 1);
  }
  return null;
}

/**
 * Retourne la date et le solde réel compté (`countedCashCents`) de la dernière journée clôturée
 * antérieure à `date` pour une caisse donnée (ignore les jours de fermeture).
 */
export function previousClosingCash(
  state: CashJournalState,
  registerId: string,
  date: string,
): { date: string; cents: number } | null {
  if (!isIsoDay(date)) return null;
  let latestDate = "";
  let latestCents: number | null = null;
  for (const entry of Object.values(state.entries)) {
    if (entry.registerId !== registerId) continue;
    if (entry.status !== "closed" || entry.countedCashCents === null) continue;
    if (entry.date >= date) continue;
    if (entry.date > latestDate) {
      latestDate = entry.date;
      latestCents = entry.countedCashCents;
    }
  }
  return latestDate && latestCents !== null ? { date: latestDate, cents: latestCents } : null;
}

export type MonthDayModel = {
  date: string;
  day: number;
  aggStatus: DayStatus | null;
  counts: DayStatusCounts;
  isBeforeFirstClosed: boolean;
  isAllLocked: boolean;
  unlockedMissingCount: number;
  lockedNotClosedCount: number;
  earliestBlocker: string | null;
  targetRegisterId: string;
  daySalesCents: number;
};

/**
 * Construit en un seul passage le modèle d'affichage complet de chaque cellule d'un mois
 * (états agrégés, compteurs, verrouillage séquentiel par caisse et borne de la première clôture).
 */
export function buildMonthCells(
  state: CashJournalState,
  year: number,
  monthZeroBased: number,
): {
  cells: (MonthDayModel | null)[];
  earliestClosed: string | null;
  earliestBlocking: string | null;
  earliestBlockingRegisterId: string | null;
} {
  const rawCells = monthGrid(year, monthZeroBased);
  let lastCellDate: string | null = null;
  for (let i = rawCells.length - 1; i >= 0; i--) {
    if (rawCells[i]) {
      lastCellDate = rawCells[i]!.date;
      break;
    }
  }

  const blockingByRegister = new Map<string, string | null>();
  let earliestBlocking: string | null = null;
  let earliestBlockingRegisterId: string | null = null;
  for (const r of state.registers) {
    const blocker = lastCellDate ? registerBlockingDate(state, r.id, lastCellDate) : null;
    blockingByRegister.set(r.id, blocker);
    if (blocker && (!earliestBlocking || blocker < earliestBlocking)) {
      earliestBlocking = blocker;
      earliestBlockingRegisterId = r.id;
    }
  }

  const earliestClosed = firstClosedDate(state);
  const fallbackRegisterId = state.registers[0]?.id ?? "";

  const cells: (MonthDayModel | null)[] = rawCells.map((cell) => {
    if (!cell) return null;
    const aggStatus = dayAggregateStatus(state, cell.date);
    const counts = dayStatusCounts(state, cell.date);
    const isBeforeFirstClosed = Boolean(earliestClosed && cell.date < earliestClosed);

    let lockedCount = 0;
    let unlockedMissingCount = 0;
    let lockedNotClosedCount = 0;
    let earliestBlocker: string | null = null;
    let firstUnlockedRegisterId: string | null = null;
    let daySalesCents = 0;

    for (const r of state.registers) {
      const entry = state.entries[entryKey(r.id, cell.date)];
      if (entry && entry.status !== "rest") daySalesCents += salesTotalCents(entry, state.categories);
      const regBlocker = blockingByRegister.get(r.id) ?? null;
      const regLocked = Boolean(regBlocker && cell.date > regBlocker);
      if (regLocked) {
        lockedCount++;
        if (regBlocker && (!earliestBlocker || regBlocker < earliestBlocker)) earliestBlocker = regBlocker;
        if (entry?.status !== "closed" && entry?.status !== "rest") lockedNotClosedCount++;
      } else {
        if (!firstUnlockedRegisterId) firstUnlockedRegisterId = r.id;
        if (!entry?.status) unlockedMissingCount++;
      }
    }

    return {
      date: cell.date,
      day: cell.day,
      aggStatus,
      counts,
      isBeforeFirstClosed,
      isAllLocked: !isBeforeFirstClosed && counts.total > 0 && lockedCount === counts.total,
      unlockedMissingCount,
      lockedNotClosedCount,
      earliestBlocker,
      targetRegisterId: firstUnlockedRegisterId ?? fallbackRegisterId,
      daySalesCents,
    };
  });

  return { cells, earliestClosed, earliestBlocking, earliestBlockingRegisterId };
}
