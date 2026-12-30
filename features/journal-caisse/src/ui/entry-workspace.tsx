"use client";

import { ArrowLeft, ArrowRight, ClipboardList, Lock, Store } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { formatLongDay } from "@casier/core/dates";
import { Button } from "@casier/ui/components/button";
import { StickyTabBar } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useCashJournal } from "../application/use-cash-journal";
import { entryKey, firstClosedDate, registerBlockingDate } from "../domain/cash-journal";
import { CashJournalDayRecap } from "./day-recap";
import { CashJournalEntryView } from "./entry-view";

const RECAP_TAB = "recap";

type CashJournalEntryWorkspaceProps = {
  date: string;
  registerId?: string;
  onSelectDate?: (nextDate: string, nextRegisterId?: string) => void;
};

/**
 * Espace de saisie journalière : un onglet par caisse configurée, et un onglet « Récapitulatif » supplémentaire
 * lorsqu'il y a plusieurs caisses.
 */
export function CashJournalEntryWorkspace({ date, registerId, onSelectDate }: CashJournalEntryWorkspaceProps) {
  const { t } = useTranslation(["journal-caisse", "common"]);
  const locale = useLocale();
  const { state } = useCashJournal();
  const hasMultiple = state.registers.length > 1;

  const initialTab =
    registerId === RECAP_TAB && hasMultiple
      ? RECAP_TAB
      : (state.registers.find((r) => r.id === registerId)?.id ?? state.registers[0]?.id ?? "");

  const [activeTab, setActiveTab] = useState<string>(initialTab);

  // Garantit que l'onglet actif reste valide si les caisses changent.
  const currentTab =
    activeTab === RECAP_TAB && hasMultiple
      ? RECAP_TAB
      : (state.registers.find((r) => r.id === activeTab)?.id ?? state.registers[0]?.id ?? "");

  const dateLabel = useMemo(() => formatLongDay(date, locale), [date, locale]);

  const earliestClosed = useMemo(() => firstClosedDate(state), [state]);
  const isBeforeFirstClosed = Boolean(earliestClosed && date < earliestClosed);
  const earliestClosedLabel = useMemo(
    () => (earliestClosed ? formatLongDay(earliestClosed, locale) : null),
    [earliestClosed, locale],
  );

  const currentBlockingDate = useMemo(
    () => (currentTab && currentTab !== RECAP_TAB ? registerBlockingDate(state, currentTab, date) : null),
    [state, currentTab, date],
  );

  const selectTab = (next: string) => {
    setActiveTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("date", date);
    url.searchParams.set("caisse", next);
    window.history.replaceState(null, "", url.pathname + url.search);
  };

  if (state.registers.length === 0) {
    return (
      <div className="grid gap-4">
        <Button
          variant="outline"
          size="icon"
          aria-label={t("entry.back")}
          nativeButton={false}
          render={<Link href="/journal-caisse" />}
        >
          <ArrowLeft />
        </Button>
        <p className="text-muted-foreground text-sm">{t("settings.registers.empty")}</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          aria-label={t("entry.back")}
          nativeButton={false}
          render={<Link href="/journal-caisse" />}
        >
          <ArrowLeft />
        </Button>
        <h1 className="text-2xl font-semibold">{t("entry.title", { date: dateLabel })}</h1>
      </div>

      {isBeforeFirstClosed && earliestClosed && earliestClosedLabel ? (
        <div className="bg-card/50 grid min-h-[26rem] place-content-center justify-items-center gap-5 rounded-2xl border border-dashed px-6 py-16 text-center">
          <span className="bg-muted text-muted-foreground grid size-16 place-items-center rounded-2xl">
            <Lock className="size-7" aria-hidden />
          </span>
          <div className="grid max-w-md gap-1.5">
            <h2 className="text-xl font-semibold">{t("entry.beforeStartTitle")}</h2>
            <p className="text-muted-foreground text-sm">
              {t("entry.beforeStartDescription", { date: earliestClosedLabel })}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {onSelectDate ? (
              <Button onClick={() => onSelectDate(earliestClosed)}>
                <span>{t("entry.openBlockingDay", { date: earliestClosedLabel })}</span>
                <ArrowRight />
              </Button>
            ) : (
              <Button nativeButton={false} render={<Link href={`/journal-caisse/saisie?date=${earliestClosed}`} />}>
                <span>{t("entry.openBlockingDay", { date: earliestClosedLabel })}</span>
                <ArrowRight />
              </Button>
            )}
            <Button variant="outline" nativeButton={false} render={<Link href="/journal-caisse" />}>
              {t("entry.openingModal.backToCalendar")}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <StickyTabBar>
            <Tabs value={currentTab} onValueChange={(v) => v && selectTab(String(v))}>
              <TabsList
                variant="line"
                className="h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b p-0"
              >
                {state.registers.map((r) => {
                  const status = state.entries[entryKey(r.id, date)]?.status ?? null;
                  const regLocked = Boolean(registerBlockingDate(state, r.id, date)) && status !== "closed";
                  return (
                    <TabsTrigger key={r.id} value={r.id} className="flex-none px-1 pb-3">
                      <Store />
                      <span>{r.name}</span>
                      {regLocked ? (
                        <Lock className="text-muted-foreground size-3.5 shrink-0" aria-label={t("legend.locked")} />
                      ) : (
                        <span
                          className={cn("size-2 shrink-0 rounded-full", {
                            "bg-emerald-500": status === "closed",
                            "bg-rose-500": status === "open",
                            "bg-slate-400 dark:bg-slate-500": status === "rest",
                            "border-muted-foreground/50 border": !status,
                          })}
                          aria-hidden
                        />
                      )}
                    </TabsTrigger>
                  );
                })}
                {hasMultiple && (
                  <TabsTrigger value={RECAP_TAB} className="flex-none px-1 pb-3">
                    <ClipboardList />
                    <span>{t("entry.recap.tab")}</span>
                  </TabsTrigger>
                )}
              </TabsList>
            </Tabs>
          </StickyTabBar>

          {currentTab === RECAP_TAB && hasMultiple ? (
            <CashJournalDayRecap date={date} onOpenRegister={selectTab} />
          ) : (
            <CashJournalEntryView
              key={`${currentTab}-${date}`}
              date={date}
              registerId={currentTab}
              blockedBy={currentBlockingDate}
              onSelectDate={onSelectDate}
              embedded
            />
          )}
        </>
      )}
    </div>
  );
}
