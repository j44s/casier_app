"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useServices } from "@casier/account/lib/access-store";
import { PageStack } from "@casier/ui/components/page-stack";

import { CashJournalSettingsView } from "./ui/settings-view";

export default function JournalCaisseSettingsPage() {
  const router = useRouter();
  const { can } = useServices();
  // Les paramètres ne sont accessibles que si le service principal « journal-caisse » est aussi actif.
  const [canJournal, canSettings] = can(["journal-caisse", "journal-caisse-parametres"]);
  const allowed = canJournal && canSettings;

  useEffect(() => {
    if (!allowed) router.replace("/");
  }, [allowed, router]);

  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        {allowed ? <CashJournalSettingsView /> : null}
      </div>
    </PageStack>
  );
}
