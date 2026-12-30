"use client";

import { Calculator, CircleAlert, CircleCheck, Lock, Settings } from "lucide-react";
import Link from "next/link";

import { formatLongDay } from "@casier/core/dates";
import { Tooltip, TooltipContent, TooltipTrigger } from "@casier/ui/components/tooltip";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

export type CashJournalBadgeTone = "success" | "warning" | "danger" | "neutral";

export type CashJournalRegisterSummary = {
  id: string;
  name: string;
  state: "closed" | "open" | "locked" | "toEnter";
  blockerDate: string | null;
  href: string;
};

type AmountDisplayProps = {
  exact: string;
  compact: string;
  abbreviated: boolean;
  className: string;
};

function AmountDisplay({ exact, compact, abbreviated, className }: AmountDisplayProps) {
  if (!abbreviated) return <span className={className}>{exact}</span>;
  return (
    <Tooltip>
      <TooltipTrigger render={<span className={cn("w-fit cursor-help underline decoration-dotted", className)} />}>
        {compact}
      </TooltipTrigger>
      <TooltipContent>{exact}</TooltipContent>
    </Tooltip>
  );
}

type CashJournalCompactViewProps = {
  href: string;
  setupComplete: boolean;
  exactAmount: string;
  compactAmount: string;
  isAbbreviated: boolean;
  badgeTone: CashJournalBadgeTone;
  badgeLabel: string;
};

/** Variante compacte (hauteur ≤ 150 px) du widget Journal de caisse. */
export function CashJournalCompactView({
  href,
  setupComplete,
  exactAmount,
  compactAmount,
  isAbbreviated,
  badgeTone,
  badgeLabel,
}: CashJournalCompactViewProps) {
  const { t } = useTranslation("journal-caisse");
  return (
    <Link
      href={href}
      className="bg-card hover:bg-muted/50 focus-visible:ring-ring flex h-full items-center gap-3 overflow-hidden rounded-xl border px-4 transition-colors outline-none focus-visible:ring-2"
    >
      <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-xl">
        <Calculator className="size-5" aria-hidden="true" />
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-muted-foreground truncate text-xs font-medium">{t("widgets.cashJournal.title")}</span>
        {setupComplete ? (
          <AmountDisplay
            exact={exactAmount}
            compact={compactAmount}
            abbreviated={isAbbreviated}
            className="truncate text-lg leading-tight font-bold tabular-nums"
          />
        ) : (
          <span className="truncate text-sm font-medium">{t("widgets.cashJournal.setupPending")}</span>
        )}
      </div>
      <span
        className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums", {
          "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300": badgeTone === "success",
          "bg-amber-500/15 text-amber-700 dark:text-amber-300": badgeTone === "warning",
          "bg-rose-500/15 text-rose-700 dark:text-rose-300": badgeTone === "danger",
          "bg-muted text-muted-foreground": badgeTone === "neutral",
        })}
      >
        {badgeLabel}
      </span>
    </Link>
  );
}

type CashJournalSetupViewProps = {
  monthLabel: string;
  setupDone: number;
  setupTotal: number;
  badgeLabel: string;
};

/** État paramétrage incomplet du widget Journal de caisse (standard et large). */
export function CashJournalSetupView({ monthLabel, setupDone, setupTotal, badgeLabel }: CashJournalSetupViewProps) {
  const { t } = useTranslation("journal-caisse");
  return (
    <Link
      href="/journal-caisse/parametres"
      className="bg-card hover:bg-muted/50 focus-visible:ring-ring @container flex h-full flex-col justify-between gap-4 overflow-hidden rounded-xl border p-5 transition-colors outline-none focus-visible:ring-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-xl">
            <Calculator className="size-5" aria-hidden="true" />
          </span>
          <div className="grid min-w-0">
            <span className="truncate text-sm font-semibold">{t("widgets.cashJournal.title")}</span>
            <span className="text-muted-foreground truncate text-xs">{monthLabel}</span>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 tabular-nums dark:text-amber-300">
          {badgeLabel}
        </span>
      </div>

      <div className="grid gap-2.5">
        <p className="text-sm font-medium">{t("widgets.cashJournal.setupPending")}</p>
        <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full" aria-hidden="true">
          <div
            className="h-full rounded-full bg-amber-500 transition-all"
            style={{ width: `${(setupDone / setupTotal) * 100}%` }}
          />
        </div>
        <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
          <span className="tabular-nums">
            {t("widgets.cashJournal.setupProgress", { done: setupDone, total: setupTotal })}
          </span>
          <span className="text-primary inline-flex shrink-0 items-center gap-1 font-medium">
            <Settings className="size-3.5" aria-hidden="true" />
            {t("page.settings")}
          </span>
        </div>
      </div>
    </Link>
  );
}

type CashJournalWideViewProps = {
  today: string;
  subtitle: string;
  exactAmount: string;
  compactAmount: string;
  isAbbreviated: boolean;
  hasEntries: boolean;
  closedPct: number;
  openPct: number;
  closedCount: number;
  openCount: number;
  lockedCount: number;
  registersSummary: readonly CashJournalRegisterSummary[];
};

/** Variante large (≥ 1/2 et ≥ 460 px) : synthèse mensuelle à gauche + état par caisse à droite. */
export function CashJournalWideView({
  today,
  subtitle,
  exactAmount,
  compactAmount,
  isAbbreviated,
  hasEntries,
  closedPct,
  openPct,
  closedCount,
  openCount,
  lockedCount,
  registersSummary,
}: CashJournalWideViewProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  return (
    <div className="bg-card grid h-full gap-5 overflow-hidden rounded-xl border p-5 sm:grid-cols-[1fr_1px_1fr]">
      <Link
        href="/journal-caisse"
        className="focus-visible:ring-ring flex min-w-0 flex-col justify-between gap-4 rounded-lg outline-none focus-visible:ring-2"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-xl">
              <Calculator className="size-5" aria-hidden="true" />
            </span>
            <div className="grid min-w-0">
              <span className="truncate text-sm font-semibold">{t("widgets.cashJournal.title")}</span>
              <span className="text-muted-foreground truncate text-xs">{subtitle}</span>
            </div>
          </div>
        </div>

        <div className="grid gap-3">
          <AmountDisplay
            exact={exactAmount}
            compact={compactAmount}
            abbreviated={isAbbreviated}
            className="truncate text-3xl font-bold tracking-tight tabular-nums"
          />
          {hasEntries && (
            <div className="bg-muted flex h-1.5 w-full overflow-hidden rounded-full" aria-hidden="true">
              {closedPct > 0 && <span className="h-full bg-emerald-500" style={{ width: `${closedPct}%` }} />}
              {openPct > 0 && <span className="h-full bg-rose-500" style={{ width: `${openPct}%` }} />}
            </div>
          )}
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
            {closedCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <CircleCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                {t("widgets.cashJournal.closedCount", { count: closedCount })}
              </span>
            )}
            {openCount > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-300">
                <CircleAlert className="size-3.5" aria-hidden="true" />
                {t("widgets.cashJournal.openCount", { count: openCount })}
              </span>
            )}
            {lockedCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <Lock className="size-3" aria-hidden="true" />
                {t("widgets.cashJournal.lockedCount", { count: lockedCount })}
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="bg-border hidden sm:block" aria-hidden="true" />

      <div className="flex min-w-0 flex-col gap-3">
        <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {t("entry.recap.byRegister")}
        </span>
        <ul className="grid gap-2 text-xs">
          {registersSummary.slice(0, 4).map((r) => {
            const blockerLabel = r.blockerDate ? formatLongDay(r.blockerDate, locale) : "";
            const statusLabel =
              r.state === "closed"
                ? t("widgets.cashJournal.statusClosed")
                : r.state === "open"
                  ? t("widgets.cashJournal.statusOpen", { date: blockerLabel || formatLongDay(today, locale) })
                  : r.state === "locked"
                    ? t("widgets.cashJournal.statusLocked", { date: blockerLabel })
                    : t("widgets.cashJournal.statusToEnter");
            return (
              <li key={r.id}>
                <Link
                  href={r.href}
                  className="bg-background/60 hover:bg-muted/60 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors"
                >
                  <span className="inline-flex min-w-0 items-center gap-2 font-medium">
                    {r.state === "locked" ? (
                      <Lock className="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <span
                        className={cn("size-2 shrink-0 rounded-full", {
                          "bg-emerald-500": r.state === "closed",
                          "bg-rose-500": r.state === "open",
                          "border-muted-foreground/60 border": r.state === "toEnter",
                        })}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{r.name}</span>
                  </span>
                  <span
                    className={cn("shrink-0 truncate text-right", {
                      "font-medium text-rose-700 dark:text-rose-300": r.state === "open",
                      "text-emerald-700 dark:text-emerald-300": r.state === "closed",
                      "text-muted-foreground": r.state === "locked" || r.state === "toEnter",
                    })}
                  >
                    {statusLabel}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

type CashJournalStandardViewProps = {
  href: string;
  subtitle: string;
  badgeTone: CashJournalBadgeTone;
  badgeLabel: string;
  exactAmount: string;
  compactAmount: string;
  isAbbreviated: boolean;
  hasEntries: boolean;
  closedPct: number;
  openPct: number;
  closedCount: number;
  openCount: number;
  earliestOpenDate: string | null;
  allUpToDate: boolean;
  nextActionLabel: string;
};

/** Variante standard du widget Journal de caisse. */
export function CashJournalStandardView({
  href,
  subtitle,
  badgeTone,
  badgeLabel,
  exactAmount,
  compactAmount,
  isAbbreviated,
  hasEntries,
  closedPct,
  openPct,
  closedCount,
  openCount,
  earliestOpenDate,
  allUpToDate,
  nextActionLabel,
}: CashJournalStandardViewProps) {
  const { t } = useTranslation("journal-caisse");
  return (
    <Link
      href={href}
      className="bg-card hover:bg-muted/50 focus-visible:ring-ring @container flex h-full flex-col justify-between gap-4 overflow-hidden rounded-xl border p-5 transition-colors outline-none focus-visible:ring-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-xl">
            <Calculator className="size-5" aria-hidden="true" />
          </span>
          <div className="grid min-w-0">
            <span className="truncate text-sm font-semibold">{t("widgets.cashJournal.title")}</span>
            <span className="text-muted-foreground truncate text-xs">{subtitle}</span>
          </div>
        </div>
        <span
          className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums", {
            "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300": badgeTone === "success",
            "bg-rose-500/15 text-rose-700 dark:text-rose-300": badgeTone === "danger",
            "bg-muted text-muted-foreground": badgeTone === "neutral" || badgeTone === "warning",
          })}
        >
          {badgeLabel}
        </span>
      </div>

      <div className="grid gap-3">
        <AmountDisplay
          exact={exactAmount}
          compact={compactAmount}
          abbreviated={isAbbreviated}
          className="truncate text-2xl font-bold tracking-tight tabular-nums @sm:text-3xl"
        />
        {hasEntries && (
          <div className="bg-muted flex h-1.5 w-full overflow-hidden rounded-full" aria-hidden="true">
            {closedPct > 0 && <span className="h-full bg-emerald-500" style={{ width: `${closedPct}%` }} />}
            {openPct > 0 && <span className="h-full bg-rose-500" style={{ width: `${openPct}%` }} />}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
            {closedCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <CircleCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                {t("widgets.cashJournal.closedCount", { count: closedCount })}
              </span>
            )}
            {openCount > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-300">
                <CircleAlert className="size-3.5" aria-hidden="true" />
                {t("widgets.cashJournal.openCount", { count: openCount })}
              </span>
            )}
          </div>
          <span
            className={cn("truncate font-medium", {
              "text-rose-700 dark:text-rose-300": Boolean(earliestOpenDate),
              "text-emerald-700 dark:text-emerald-300": allUpToDate,
              "text-muted-foreground": !earliestOpenDate && !allUpToDate,
            })}
          >
            {nextActionLabel}
          </span>
        </div>
      </div>
    </Link>
  );
}
