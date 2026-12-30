"use client";

import { ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Euro, Lock } from "lucide-react";
import Link from "next/link";

import { formatCents } from "@casier/core/amount";
import { Button } from "@casier/ui/components/button";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

type CalendarKpiStripProps = {
  totalMonth: number;
  closedCount: number;
  openCount: number;
};

/** Bandeau des 3 indicateurs mensuels consolidés toutes caisses. */
export function CalendarKpiStrip({ totalMonth, closedCount, openCount }: CalendarKpiStripProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="bg-card flex items-center gap-3 rounded-xl border px-4 py-3">
        <span className="bg-muted text-foreground grid size-9 shrink-0 place-items-center rounded-full">
          <Euro className="size-4" />
        </span>
        <span className="grid min-w-0">
          <span className="text-muted-foreground truncate text-xs">{t("page.monthTotal")}</span>
          <span className="text-lg font-semibold tabular-nums">{formatCents(totalMonth, locale)}</span>
        </span>
      </div>
      <div className="bg-card flex items-center gap-3 rounded-xl border px-4 py-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <CircleCheck className="size-4" />
        </span>
        <span className="grid min-w-0">
          <span className="text-muted-foreground truncate text-xs">{t("page.closedDays")}</span>
          <span className="text-lg font-semibold tabular-nums">{closedCount}</span>
        </span>
      </div>
      <div className="bg-card flex items-center gap-3 rounded-xl border px-4 py-3">
        <span
          className={cn("grid size-9 shrink-0 place-items-center rounded-full", {
            "bg-amber-500/10 text-amber-600 dark:text-amber-400": openCount > 0,
            "bg-muted text-muted-foreground": openCount <= 0,
          })}
        >
          <CircleAlert className="size-4" />
        </span>
        <span className="grid min-w-0">
          <span className="text-muted-foreground truncate text-xs">{t("page.openDays")}</span>
          <span className="text-lg font-semibold tabular-nums">{openCount}</span>
        </span>
      </div>
    </div>
  );
}

type CalendarToolbarProps = {
  monthLabel: string;
  todayLabel: string;
  totalMonth: number;
  onShiftMonth: (delta: number) => void;
};

/** Barre supérieure de la carte calendrier : navigation par mois, date du jour, total TTC et légende. */
export function CalendarToolbar({ monthLabel, todayLabel, totalMonth, onShiftMonth }: CalendarToolbarProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("calendar.previousMonth")}
          onClick={() => onShiftMonth(-1)}
        >
          <ChevronLeft />
        </Button>
        <span className="min-w-44 text-center text-base font-semibold">{monthLabel}</span>
        <Button variant="ghost" size="icon-sm" aria-label={t("calendar.nextMonth")} onClick={() => onShiftMonth(1)}>
          <ChevronRight />
        </Button>
      </div>

      <div className="grid justify-items-start gap-1.5 sm:justify-items-end">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
          <span className="font-medium">{t("page.today", { date: todayLabel })}</span>
          <span className="font-semibold tabular-nums">
            {t("page.ttc", { amount: formatCents(totalMonth, locale) })}
          </span>
        </div>
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px] bg-emerald-500" aria-hidden />
            {t("legend.closed")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px] bg-rose-500" aria-hidden />
            {t("legend.open")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="border-muted-foreground/50 size-2.5 rounded-[3px] border" aria-hidden />
            {t("legend.missing")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px] bg-slate-500" aria-hidden />
            {t("legend.rest")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3" aria-hidden />
            {t("legend.locked")}
          </span>
        </div>
      </div>
    </div>
  );
}

type CalendarLockBannerProps = {
  blockingDate: string;
  blockingDateLabel: string;
  registerId: string | null;
  canViewEntry: boolean;
};

/** Bannière affichée au-dessus de la grille lorsqu'au moins une caisse reste à clôturer sur un jour antérieur. */
export function CalendarLockBanner({
  blockingDate,
  blockingDateLabel,
  registerId,
  canViewEntry,
}: CalendarLockBannerProps) {
  const { t } = useTranslation("journal-caisse");
  const href = registerId
    ? `/journal-caisse/saisie?date=${blockingDate}&caisse=${encodeURIComponent(registerId)}`
    : `/journal-caisse/saisie?date=${blockingDate}`;
  return (
    <div className="bg-muted/50 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm">
      <span className="text-muted-foreground flex items-center gap-2">
        <Lock className="size-4 shrink-0" aria-hidden />
        <span>{t("calendar.nextDayLockedBanner", { date: blockingDateLabel })}</span>
      </span>
      {canViewEntry && (
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href={href} />}>
          {t("calendar.openBlockingDay", { date: blockingDateLabel })}
        </Button>
      )}
    </div>
  );
}
