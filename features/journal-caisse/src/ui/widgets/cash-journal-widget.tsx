"use client";

import { useMemo } from "react";

import { formatCents, formatEurosCompact } from "@casier/core/amount";
import { formatLongDay, formatMonthLabel, localDay } from "@casier/core/dates";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { useWidgetSize, widgetVariant } from "@casier/ui/widgets/widget-size";

import { useCashJournal } from "../../application/use-cash-journal";
import { entryKey, monthTotalCents, registerBlockingDate, setupStatus } from "../../domain/cash-journal";
// Déclare l'espace de noms du paquet à l'application, qui affiche ce widget sur l'accueil.
import type {} from "../../i18n/messages";
import {
  type CashJournalBadgeTone,
  CashJournalCompactView,
  type CashJournalRegisterSummary,
  CashJournalSetupView,
  CashJournalStandardView,
  CashJournalWideView,
} from "./cash-journal-widget-views";

/**
 * Widget d'accueil « Journal de caisse » :
 * - s'adapte à sa taille (`compact`, `standard`, `wide`) ;
 * - couvre les 5 états métier : paramétrage incomplet, aucune saisie, en cours / bloqué, mixte multi-caisse, à jour.
 */
export function CashJournalWidget() {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  const { state } = useCashJournal();
  const variant = widgetVariant(
    useWidgetSize(),
    {
      compact: { maxHeight: 150 },
      wide: { minShare: 0.5, minWidth: 460 },
    },
    "standard",
  );

  const today = localDay(new Date());
  const { year, month, monthPrefix, monthLabel } = useMemo(() => {
    const d = new Date(`${today}T00:00:00`);
    const y = d.getFullYear();
    const m = d.getMonth();
    return {
      year: y,
      month: m,
      monthPrefix: `${y}-${String(m + 1).padStart(2, "0")}-`,
      monthLabel: formatMonthLabel(y, m, locale),
    };
  }, [today, locale]);

  const setup = useMemo(() => setupStatus(state), [state]);
  const setupDone = setup.checks.filter((c) => c.ok).length;
  const setupTotal = setup.checks.length;

  const { totalCents, closedCount, openCount, lockedCount, earliestOpenDate, earliestHref, registersSummary } =
    useMemo(() => {
      const ids = new Set(state.registers.map((r) => r.id));
      const total = state.registers.reduce((sum, r) => sum + monthTotalCents(state, r.id, year, month), 0);
      const monthEntries = Object.values(state.entries).filter(
        (e) => ids.has(e.registerId) && e.date.startsWith(monthPrefix),
      );
      const closed = monthEntries.filter((e) => e.status === "closed").length;
      const open = monthEntries.filter((e) => e.status === "open").length;

      let locked = 0;
      let minBlocker: string | null = null;
      let minRegisterId: string | null = null;
      const summaries: CashJournalRegisterSummary[] = state.registers.map((r) => {
        const blocker = registerBlockingDate(state, r.id, today);
        const todayEntry = state.entries[entryKey(r.id, today)];
        let regState: CashJournalRegisterSummary["state"] = "toEnter";
        let targetDate = today;

        if (todayEntry?.status === "closed") {
          regState = "closed";
        } else if (todayEntry?.status === "open") {
          regState = "open";
        } else if (blocker) {
          const blockerStatus = state.entries[entryKey(r.id, blocker)]?.status;
          regState = blockerStatus === "open" ? "open" : "locked";
          targetDate = blocker;
          locked++;
          if (!minBlocker || blocker < minBlocker) {
            minBlocker = blocker;
            minRegisterId = r.id;
          }
        }

        return {
          id: r.id,
          name: r.name,
          state: regState,
          blockerDate: blocker,
          href: `/journal-caisse/saisie?date=${targetDate}&caisse=${encodeURIComponent(r.id)}`,
        };
      });

      const actionHref =
        minBlocker && minRegisterId
          ? `/journal-caisse/saisie?date=${minBlocker}&caisse=${encodeURIComponent(minRegisterId)}`
          : "/journal-caisse";

      return {
        totalCents: total,
        closedCount: closed,
        openCount: open,
        lockedCount: locked,
        earliestOpenDate: minBlocker,
        earliestHref: actionHref,
        registersSummary: summaries,
      };
    }, [state, year, month, monthPrefix, today]);

  const subtitle =
    state.registers.length > 1
      ? t("widgets.cashJournal.registersSubtitle", { count: state.registers.length, month: monthLabel })
      : monthLabel;

  const exactAmount = formatCents(totalCents, locale);
  const compactAmount = formatEurosCompact(totalCents / 100, locale);
  const isAbbreviated = Math.abs(totalCents) >= 1_000_000;
  const totalTracked = closedCount + openCount;
  const closedPct = totalTracked > 0 ? (closedCount / totalTracked) * 100 : 0;
  const openPct = totalTracked > 0 ? (openCount / totalTracked) * 100 : 0;
  const hasEntries = totalTracked > 0;
  const allUpToDate = setup.complete && hasEntries && openCount === 0 && !earliestOpenDate;

  const badgeTone: CashJournalBadgeTone = !setup.complete
    ? "warning"
    : openCount > 0 || earliestOpenDate
      ? "danger"
      : allUpToDate
        ? "success"
        : "neutral";

  const badgeLabel = !setup.complete
    ? `${setupDone}/${setupTotal}`
    : openCount > 0
      ? t("widgets.cashJournal.openCount", { count: openCount })
      : allUpToDate
        ? t("widgets.cashJournal.statusClosed")
        : t("widgets.cashJournal.statusToEnter");

  const nextActionLabel = earliestOpenDate
    ? t("widgets.cashJournal.nextAction", { date: formatLongDay(earliestOpenDate, locale) })
    : allUpToDate
      ? t("widgets.cashJournal.allUpToDate")
      : t("widgets.cashJournal.noEntryYet");

  const href = !setup.complete ? "/journal-caisse/parametres" : earliestHref;

  if (variant === "compact") {
    return (
      <CashJournalCompactView
        href={href}
        setupComplete={setup.complete}
        exactAmount={exactAmount}
        compactAmount={compactAmount}
        isAbbreviated={isAbbreviated}
        badgeTone={badgeTone}
        badgeLabel={badgeLabel}
      />
    );
  }

  if (!setup.complete) {
    return (
      <CashJournalSetupView
        monthLabel={monthLabel}
        setupDone={setupDone}
        setupTotal={setupTotal}
        badgeLabel={badgeLabel}
      />
    );
  }

  if (variant === "wide") {
    return (
      <CashJournalWideView
        today={today}
        subtitle={subtitle}
        exactAmount={exactAmount}
        compactAmount={compactAmount}
        isAbbreviated={isAbbreviated}
        hasEntries={hasEntries}
        closedPct={closedPct}
        openPct={openPct}
        closedCount={closedCount}
        openCount={openCount}
        lockedCount={lockedCount}
        registersSummary={registersSummary}
      />
    );
  }

  return (
    <CashJournalStandardView
      href={href}
      subtitle={subtitle}
      badgeTone={badgeTone}
      badgeLabel={badgeLabel}
      exactAmount={exactAmount}
      compactAmount={compactAmount}
      isAbbreviated={isAbbreviated}
      hasEntries={hasEntries}
      closedPct={closedPct}
      openPct={openPct}
      closedCount={closedCount}
      openCount={openCount}
      earliestOpenDate={earliestOpenDate}
      allUpToDate={allUpToDate}
      nextActionLabel={nextActionLabel}
    />
  );
}
