"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useServices } from "@casier/account/lib/access-store";
import { localDay } from "@casier/core/dates";
import { isIsoDate } from "@casier/core/validation";
import { PageStack } from "@casier/ui/components/page-stack";

import { useCashJournal } from "./application/use-cash-journal";
import { setupStatus } from "./domain/cash-journal";
import { CashJournalEntryWorkspace } from "./ui/entry-workspace";

/**
 * Route `/journal-caisse/saisie?date=YYYY-MM-DD&caisse=<id>` : lit les paramètres après l'hydratation
 * (sans `useSearchParams`) pour conserver une page statique.
 */
export default function JournalCaisseEntryPage() {
  const router = useRouter();
  const { can } = useServices();
  const { state } = useCashJournal();
  const setupComplete = setupStatus(state).complete;
  // La saisie n'est accessible que si le service principal « journal-caisse » est actif et le paramétrage finalisé.
  const [canJournal, canEntry] = can(["journal-caisse", "journal-caisse-saisie"]);
  const allowed = canJournal && canEntry && setupComplete;
  const [hydrated, setHydrated] = useState(false);
  const [params, setParams] = useState<{ date: string; registerId?: string } | null>(null);

  useEffect(() => {
    setHydrated(true);
    const sp = new URLSearchParams(window.location.search);
    const rawDate = sp.get("date");
    const registerId = sp.get("caisse") ?? undefined;
    setParams({
      date: isIsoDate(rawDate) ? rawDate : localDay(new Date()),
      registerId,
    });
  }, []);

  useEffect(() => {
    if (!hydrated || allowed) return;
    router.replace(canJournal ? "/journal-caisse" : "/");
  }, [hydrated, allowed, canJournal, router]);

  const selectDate = (nextDate: string, nextRegisterId?: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set("date", nextDate);
    if (nextRegisterId) url.searchParams.set("caisse", nextRegisterId);
    else url.searchParams.delete("caisse");
    window.history.replaceState(null, "", url.pathname + url.search);
    setParams({ date: nextDate, registerId: nextRegisterId });
  };

  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        {!hydrated || !params ? (
          <div className="bg-muted h-96 animate-pulse rounded-xl" aria-busy="true" />
        ) : !allowed ? null : (
          <CashJournalEntryWorkspace
            key={params.date}
            date={params.date}
            registerId={params.registerId}
            onSelectDate={selectDate}
          />
        )}
      </div>
    </PageStack>
  );
}
