"use client";

import { Settings } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { useServices } from "@casier/account/lib/access-store";
import { useCurrentCompany } from "@casier/account/lib/current-company";
import { formatLongDay, formatMonthLabel, localDay, weekdayLabels } from "@casier/core/dates";
import { Button } from "@casier/ui/components/button";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { useCashJournal } from "../application/use-cash-journal";
import { buildMonthCells, entryKey, monthTotalCents, registerBlockingDate, setupStatus } from "../domain/cash-journal";
import { CalendarDayCell } from "./calendar/calendar-day-cell";
import { CalendarKpiStrip, CalendarLockBanner, CalendarToolbar } from "./calendar/calendar-header";
import { CalendarWelcomeView } from "./calendar/welcome-view";

const MONTH_RE = /^(\d{4})-(\d{2})$/;

/**
 * Vue principale du journal de caisse : écran de prérequis tant que le paramétrage n'est pas finalisé, sinon
 * calendrier mensuel commun à toutes les caisses (synthèse par jour, verrouillage par caisse, borne de 1ère clôture).
 */
export function CashJournalCalendarView() {
  const { t } = useTranslation(["journal-caisse", "common"]);
  const company = useCurrentCompany();
  const locale = useLocale();
  const { can } = useServices();
  const canToggleRest = can("journal-caisse", "update");
  const canViewEntry = can("journal-caisse-saisie");
  const canSettings = can("journal-caisse-parametres");
  const { state, setDayClosedForRest } = useCashJournal();

  const today = localDay(new Date());
  const [cursor, setCursor] = useState(() => {
    const d = new Date(`${today}T00:00:00`);
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  // Relit `?mois=YYYY-MM` après hydratation (sans `useSearchParams`) pour conserver une route statique.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("mois");
    const m = raw ? MONTH_RE.exec(raw) : null;
    if (!m) return;
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    if (month >= 0 && month <= 11) setCursor({ year, month });
  }, []);

  const monthLabel = useMemo(() => formatMonthLabel(cursor.year, cursor.month, locale), [cursor, locale]);
  const todayLabel = useMemo(() => formatLongDay(today, locale), [today, locale]);
  const weekdays = useMemo(() => weekdayLabels(locale), [locale]);
  const monthPrefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}-`;

  const { cells, earliestClosed, earliestBlocking, earliestBlockingRegisterId } = useMemo(
    () => buildMonthCells(state, cursor.year, cursor.month),
    [state, cursor],
  );
  const blockingDateLabel = useMemo(
    () => (earliestBlocking ? formatLongDay(earliestBlocking, locale) : null),
    [earliestBlocking, locale],
  );
  const earliestClosedLabel = useMemo(
    () => (earliestClosed ? formatLongDay(earliestClosed, locale) : null),
    [earliestClosed, locale],
  );

  const registerIds = useMemo(() => new Set(state.registers.map((r) => r.id)), [state.registers]);
  const totalMonth = useMemo(
    () => state.registers.reduce((sum, r) => sum + monthTotalCents(state, r.id, cursor.year, cursor.month), 0),
    [state, cursor],
  );
  const monthEntries = useMemo(
    () => Object.values(state.entries).filter((e) => registerIds.has(e.registerId) && e.date.startsWith(monthPrefix)),
    [state.entries, registerIds, monthPrefix],
  );
  const closedCount = monthEntries.filter((e) => e.status === "closed").length;
  const openCount = monthEntries.filter((e) => e.status === "open").length;

  const shiftMonth = (delta: number) => {
    const nextDate = new Date(Date.UTC(cursor.year, cursor.month + delta, 1));
    const next = { year: nextDate.getUTCFullYear(), month: nextDate.getUTCMonth() };
    setCursor(next);
    const url = new URL(window.location.href);
    url.searchParams.set("mois", `${next.year}-${String(next.month + 1).padStart(2, "0")}`);
    window.history.replaceState(null, "", url.pathname + url.search);
  };

  const toggleAllRegistersRest = (date: string, rest: boolean) => {
    if (earliestClosed && date < earliestClosed) return;
    for (const r of state.registers) {
      if (state.entries[entryKey(r.id, date)]?.status === "closed") continue;
      if (registerBlockingDate(state, r.id, date)) continue;
      setDayClosedForRest(r.id, date, rest);
    }
  };

  const setup = useMemo(() => setupStatus(state), [state]);
  if (!setup.complete) return <CalendarWelcomeView checks={setup.checks} canSettings={canSettings} />;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">{t("page.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("page.description", { company: company.name })}</p>
        </div>
        {canSettings && (
          <Button variant="outline" nativeButton={false} render={<Link href="/journal-caisse/parametres" />}>
            <Settings /> {t("page.settings")}
          </Button>
        )}
      </div>

      <CalendarKpiStrip totalMonth={totalMonth} closedCount={closedCount} openCount={openCount} />

      <div className="bg-card grid gap-5 rounded-xl border p-4 sm:p-6">
        <CalendarToolbar
          monthLabel={monthLabel}
          todayLabel={todayLabel}
          totalMonth={totalMonth}
          onShiftMonth={shiftMonth}
        />

        {earliestBlocking && blockingDateLabel && (
          <CalendarLockBanner
            blockingDate={earliestBlocking}
            blockingDateLabel={blockingDateLabel}
            registerId={earliestBlockingRegisterId}
            canViewEntry={canViewEntry}
          />
        )}

        <div className="-mx-2 overflow-x-auto px-2">
          <div className="grid min-w-[720px] gap-2">
            <div className="text-muted-foreground grid grid-cols-7 gap-2 text-center text-xs font-medium capitalize">
              {weekdays.map((day) => (
                <div key={day} className="truncate py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {cells.map((model, index) =>
                model ? (
                  <CalendarDayCell
                    key={model.date}
                    model={model}
                    isToday={model.date === today}
                    earliestClosedLabel={earliestClosedLabel}
                    canViewEntry={canViewEntry}
                    canToggleRest={canToggleRest}
                    onToggleRest={toggleAllRegistersRest}
                  />
                ) : (
                  <div key={`empty-${index}`} className="min-h-32" aria-hidden />
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
