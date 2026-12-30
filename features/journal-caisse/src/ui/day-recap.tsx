"use client";

import { CheckCircle2, CircleAlert, Scale } from "lucide-react";

import { formatCents } from "@casier/core/amount";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { StatusBadge, type StatusTone } from "@casier/ui/custom/status-badge";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useCashJournal } from "../application/use-cash-journal";
import {
  cashVarianceCents,
  type DayStatus,
  dayRecapTotals,
  entryKey,
  paymentsTotalCents,
  salesTotalCents,
  theoreticalCashCents,
  vatLabel,
} from "../domain/cash-journal";

const STATUS_TONES: Record<DayStatus, StatusTone> = {
  open: "danger",
  closed: "success",
  rest: "neutral",
};

type CashJournalDayRecapProps = {
  date: string;
  onOpenRegister: (registerId: string) => void;
};

/** Onglet « Récapitulatif » de la saisie journalière : synthèse consolidée de toutes les caisses. */
export function CashJournalDayRecap({ date, onOpenRegister }: CashJournalDayRecapProps) {
  const { t } = useTranslation(["journal-caisse", "common"]);
  const locale = useLocale();
  const { state } = useCashJournal();
  const recap = dayRecapTotals(state, date);
  const balanced = recap.salesTotalCents === recap.paymentsTotalCents;
  const diff = recap.salesTotalCents - recap.paymentsTotalCents;

  return (
    <div className="grid gap-6">
      {/* Indicateurs globaux */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="bg-card flex items-center gap-3 rounded-xl border px-4 py-3">
          <span className="bg-muted text-foreground grid size-9 shrink-0 place-items-center rounded-full">
            <Scale className="size-4" aria-hidden />
          </span>
          <span className="grid min-w-0">
            <span className="text-muted-foreground truncate text-xs">{t("entry.recap.totalSales")}</span>
            <span className="text-lg font-semibold tabular-nums">{formatCents(recap.salesTotalCents, locale)}</span>
          </span>
        </div>

        <div className="bg-card flex items-center gap-3 rounded-xl border px-4 py-3">
          <span
            className={cn("grid size-9 shrink-0 place-items-center rounded-full", {
              "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400": balanced,
              "bg-amber-500/10 text-amber-600 dark:text-amber-400": !balanced,
            })}
          >
            {balanced ? (
              <CheckCircle2 className="size-4" aria-hidden />
            ) : (
              <CircleAlert className="size-4" aria-hidden />
            )}
          </span>
          <span className="grid min-w-0">
            <span className="text-muted-foreground truncate text-xs">{t("entry.recap.totalPayments")}</span>
            <span className="text-lg font-semibold tabular-nums">{formatCents(recap.paymentsTotalCents, locale)}</span>
          </span>
        </div>

        <div className="bg-card flex items-center gap-3 rounded-xl border px-4 py-3">
          <span
            className={cn("grid size-9 shrink-0 place-items-center rounded-full", {
              "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400": recap.varianceTotalCents === 0,
              "bg-amber-500/10 text-amber-600 dark:text-amber-400":
                recap.varianceTotalCents !== null && recap.varianceTotalCents !== 0,
              "bg-muted text-muted-foreground": recap.varianceTotalCents === null,
            })}
          >
            <CircleAlert className="size-4" aria-hidden />
          </span>
          <span className="grid min-w-0">
            <span className="text-muted-foreground truncate text-xs">{t("entry.recap.totalVariance")}</span>
            <span className="text-lg font-semibold tabular-nums">
              {recap.varianceTotalCents === null ? "—" : formatCents(recap.varianceTotalCents, locale)}
            </span>
          </span>
        </div>
      </div>

      {/* Synthèse par caisse */}
      <section className="bg-card overflow-hidden rounded-xl border">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
          <h2 className="text-sm font-semibold">{t("entry.recap.byRegister")}</h2>
          <StatusBadge tone={balanced ? "success" : "warning"}>
            {balanced ? t("entry.recap.balanced") : t("entry.recap.unbalanced", { amount: formatCents(diff, locale) })}
          </StatusBadge>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-5">{t("entry.recap.register")}</TableHead>
                <TableHead>{t("entry.recap.status")}</TableHead>
                <TableHead className="text-right">{t("entry.recap.opening")}</TableHead>
                <TableHead className="text-right">{t("entry.recap.sales")}</TableHead>
                <TableHead className="text-right">{t("entry.recap.payments")}</TableHead>
                <TableHead className="text-right">{t("entry.recap.theoretical")}</TableHead>
                <TableHead className="text-right">{t("entry.recap.counted")}</TableHead>
                <TableHead className="pr-5 text-right">{t("entry.recap.variance")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.registers.map((r) => {
                const entry = state.entries[entryKey(r.id, date)];
                const sales = entry ? salesTotalCents(entry, state.categories) : 0;
                const payments = entry ? paymentsTotalCents(entry, state.paymentMethods) : 0;
                const theoretical = entry ? theoreticalCashCents(entry, state.paymentMethods) : null;
                const variance = entry ? cashVarianceCents(entry, state.paymentMethods) : null;
                return (
                  <TableRow key={r.id} className="cursor-pointer" onClick={() => onOpenRegister(r.id)}>
                    <TableCell className="pl-5 font-medium">{r.name}</TableCell>
                    <TableCell>
                      {entry ? (
                        <StatusBadge tone={STATUS_TONES[entry.status]}>{t(`entry.status.${entry.status}`)}</StatusBadge>
                      ) : (
                        <span className="text-muted-foreground text-xs">{t("entry.recap.none")}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {entry?.openingBalanceCents !== undefined && entry.openingBalanceCents !== null
                        ? formatCents(entry.openingBalanceCents, locale)
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {entry ? formatCents(sales, locale) : "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {entry ? formatCents(payments, locale) : "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {theoretical !== null && entry?.status !== "rest" ? formatCents(theoretical, locale) : "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {entry?.countedCashCents !== undefined && entry.countedCashCents !== null
                        ? formatCents(entry.countedCashCents, locale)
                        : "—"}
                    </TableCell>
                    <TableCell
                      className={cn("pr-5 text-right font-medium tabular-nums", {
                        "text-emerald-600 dark:text-emerald-400": variance === 0,
                        "text-amber-600 dark:text-amber-400": variance !== null && variance !== 0,
                      })}
                    >
                      {variance !== null ? formatCents(variance, locale) : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </section>

      {/* Ventes et encaissements cumulés */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="bg-card overflow-hidden rounded-xl border">
          <div className="border-b px-5 py-3.5">
            <h2 className="text-sm font-semibold">{t("entry.recap.salesByCategory")}</h2>
          </div>
          <div className="divide-y">
            {state.categories.map((c) => {
              const line = recap.byCategory[c.id] ?? { quantity: 0, amountCents: 0 };
              return (
                <div key={c.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <span className="truncate font-medium">{c.name}</span>
                    <span className="text-muted-foreground ml-2 text-xs tabular-nums">{vatLabel(c.vatRate)}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 tabular-nums">
                    <span className="text-muted-foreground text-xs">×{line.quantity}</span>
                    <span className="font-semibold">{formatCents(line.amountCents, locale)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-card overflow-hidden rounded-xl border">
          <div className="border-b px-5 py-3.5">
            <h2 className="text-sm font-semibold">{t("entry.recap.paymentsByMethod")}</h2>
          </div>
          <div className="divide-y">
            {state.paymentMethods.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span className="truncate font-medium">{m.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatCents(recap.byPaymentMethod[m.id] ?? 0, locale)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
