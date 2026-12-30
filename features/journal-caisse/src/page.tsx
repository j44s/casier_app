"use client";

import { PageStack } from "@casier/ui/components/page-stack";

import { CashJournalCalendarView } from "./ui/calendar-view";

export default function JournalCaissePage() {
  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <CashJournalCalendarView />
      </div>
    </PageStack>
  );
}
