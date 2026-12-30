"use client";

import { Lock } from "lucide-react";
import Link from "next/link";

import { formatCents } from "@casier/core/amount";
import { formatLongDay } from "@casier/core/dates";
import { Switch } from "@casier/ui/components/switch";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { MonthDayModel } from "../../domain/cash-journal";

type CalendarDayCellProps = {
  model: MonthDayModel;
  isToday: boolean;
  earliestClosedLabel: string | null;
  canViewEntry: boolean;
  canToggleRest: boolean;
  onToggleRest: (date: string, rest: boolean) => void;
};

/** Cellule d'une journée du calendrier mensuel commun à toutes les caisses. */
export function CalendarDayCell({
  model,
  isToday,
  earliestClosedLabel,
  canViewEntry,
  canToggleRest,
  onToggleRest,
}: CalendarDayCellProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  const {
    date,
    day,
    aggStatus,
    counts,
    isBeforeFirstClosed,
    isAllLocked,
    unlockedMissingCount,
    lockedNotClosedCount,
    earliestBlocker,
    targetRegisterId,
    daySalesCents,
  } = model;

  const activeTotal = counts.total - counts.rest;
  const hasActivity = counts.closed > 0 || counts.open > 0;
  const canOpenDay = canViewEntry && !isBeforeFirstClosed && (!isAllLocked || counts.closed > 0);
  const allClosed = activeTotal > 0 && counts.closed === activeTotal;
  const dayHref = `/journal-caisse/saisie?date=${date}&caisse=${encodeURIComponent(targetRegisterId)}`;
  const cellBlockerLabel = earliestBlocker ? formatLongDay(earliestBlocker, locale) : null;

  const summaryParts: string[] = [];
  if (counts.closed > 0) summaryParts.push(t("calendar.closedCount", { count: counts.closed }));
  if (counts.open > 0) summaryParts.push(t("calendar.openCount", { count: counts.open }));
  if (unlockedMissingCount > 0) summaryParts.push(t("calendar.missingCount", { count: unlockedMissingCount }));
  if (lockedNotClosedCount > 0) summaryParts.push(t("calendar.lockedCount", { count: lockedNotClosedCount }));
  if (counts.rest > 0 && aggStatus !== "rest") summaryParts.push(t("calendar.restCount", { count: counts.rest }));

  const cellTitle =
    isBeforeFirstClosed && earliestClosedLabel
      ? t("calendar.beforeFirstClosed", { date: earliestClosedLabel })
      : isAllLocked && cellBlockerLabel
        ? t("calendar.lockedBy", { date: cellBlockerLabel })
        : [
            aggStatus === "rest" ? t("legend.rest") : summaryParts.join(" · "),
            daySalesCents > 0 ? formatCents(daySalesCents, locale) : null,
          ]
            .filter(Boolean)
            .join(" — ");

  const summaryContent = isBeforeFirstClosed ? (
    <span className="text-muted-foreground/70 text-[11px] leading-tight">{t("calendar.unavailable")}</span>
  ) : aggStatus === "rest" ? (
    <span className="text-muted-foreground flex items-center gap-1.5 text-[11px] leading-tight">
      <span className="size-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" aria-hidden />
      <span className="truncate">{t("legend.rest")}</span>
    </span>
  ) : (
    <div className="grid gap-1.5">
      {hasActivity && activeTotal > 0 && (
        <div className="bg-foreground/10 flex h-1.5 w-full overflow-hidden rounded-full" aria-hidden>
          {counts.closed > 0 && (
            <span
              className="h-full bg-emerald-500 transition-all"
              style={{ width: `${(counts.closed / activeTotal) * 100}%` }}
            />
          )}
          {counts.open > 0 && (
            <span
              className="h-full bg-rose-500 transition-all"
              style={{ width: `${(counts.open / activeTotal) * 100}%` }}
            />
          )}
        </div>
      )}
      <ul className="grid gap-0.5 text-[11px] leading-tight">
        {counts.closed > 0 && (
          <li className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
            <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden />
            <span className="truncate tabular-nums">{t("calendar.closedCount", { count: counts.closed })}</span>
          </li>
        )}
        {counts.open > 0 && (
          <li className="flex items-center gap-1.5 font-medium text-rose-700 dark:text-rose-300">
            <span className="size-1.5 shrink-0 rounded-full bg-rose-500" aria-hidden />
            <span className="truncate tabular-nums">{t("calendar.openCount", { count: counts.open })}</span>
          </li>
        )}
        {unlockedMissingCount > 0 && (
          <li
            className={cn("flex items-center gap-1.5", {
              "text-muted-foreground": hasActivity,
              "text-muted-foreground/85": !hasActivity,
            })}
          >
            <span className="border-muted-foreground/50 size-1.5 shrink-0 rounded-full border" aria-hidden />
            <span className="truncate tabular-nums">{t("calendar.missingCount", { count: unlockedMissingCount })}</span>
          </li>
        )}
        {((lockedNotClosedCount > 0 && !isAllLocked) || (isAllLocked && counts.closed === 0)) && (
          <li className="text-muted-foreground/75 flex items-center gap-1.5">
            <Lock className="size-2.5 shrink-0" aria-hidden />
            <span className="truncate tabular-nums">{t("calendar.lockedCount", { count: lockedNotClosedCount })}</span>
          </li>
        )}
        {counts.rest > 0 && (
          <li className="text-muted-foreground flex items-center gap-1.5">
            <span className="size-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" aria-hidden />
            <span className="truncate tabular-nums">{t("calendar.restCount", { count: counts.rest })}</span>
          </li>
        )}
      </ul>
    </div>
  );

  return (
    <div
      aria-disabled={isBeforeFirstClosed || undefined}
      className={cn(
        "group relative flex min-h-32 min-w-0 flex-col gap-2 overflow-hidden rounded-lg border p-2 transition-colors",
        {
          "bg-muted/20 border-border/50 text-muted-foreground opacity-50": isBeforeFirstClosed,
          "border-emerald-500/35 bg-emerald-500/10": !isBeforeFirstClosed && aggStatus === "closed",
          "border-rose-500/35 bg-rose-500/10": !isBeforeFirstClosed && aggStatus === "open" && !isAllLocked,
          "border-border bg-muted/40 text-muted-foreground": !isBeforeFirstClosed && aggStatus === "rest",
          "bg-muted/25 border-border/80 border-dashed opacity-65":
            !isBeforeFirstClosed && isAllLocked && aggStatus !== "closed",
          "bg-background hover:border-foreground/25": !isBeforeFirstClosed && !aggStatus && !isAllLocked,
          "border-foreground/30": !isBeforeFirstClosed && isToday && !aggStatus && !isAllLocked,
        },
      )}
    >
      <div className="flex items-center justify-between gap-1">
        {canOpenDay ? (
          <Link
            href={dayHref}
            className={cn(
              "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums hover:underline",
              { "bg-primary text-primary-foreground": isToday },
            )}
          >
            {day}
          </Link>
        ) : (
          <span
            className={cn(
              "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
              {
                "bg-primary text-primary-foreground": isToday,
                "text-muted-foreground": (isAllLocked || isBeforeFirstClosed) && !isToday,
              },
            )}
          >
            {day}
          </span>
        )}
        {isAllLocked ? (
          <Lock className="text-muted-foreground size-3.5 shrink-0" aria-label={t("legend.locked")} />
        ) : (
          !isBeforeFirstClosed &&
          hasActivity &&
          activeTotal > 0 && (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] leading-none font-semibold tabular-nums",
                {
                  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300": aggStatus === "closed",
                  "bg-rose-500/15 text-rose-700 dark:text-rose-300": aggStatus === "open",
                  "bg-muted text-muted-foreground": !aggStatus,
                },
              )}
            >
              {counts.closed}/{activeTotal}
            </span>
          )
        )}
      </div>

      {canOpenDay ? (
        <Link
          href={dayHref}
          title={cellTitle}
          className="hover:bg-foreground/5 flex flex-1 flex-col justify-center rounded-md px-1 py-1 transition-colors"
        >
          {summaryContent}
        </Link>
      ) : (
        <div
          title={cellTitle}
          className={cn("flex flex-1 flex-col justify-center px-1 py-1", {
            "cursor-not-allowed": isAllLocked || isBeforeFirstClosed,
          })}
        >
          {summaryContent}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-1.5 border-t border-current/10 pt-1.5">
        <span className="text-muted-foreground truncate text-[11px]">{t("calendar.rest")}</span>
        <Switch
          size="sm"
          checked={!isBeforeFirstClosed && aggStatus === "rest"}
          disabled={!canToggleRest || allClosed || isAllLocked || isBeforeFirstClosed}
          aria-label={t("calendar.restFor", { date })}
          onCheckedChange={(checked) => onToggleRest(date, checked)}
        />
      </div>
    </div>
  );
}
