"use client";

import { ClipboardList, LayoutGrid, MailOpen } from "lucide-react";
import { useEffect, useState } from "react";

import { PageStack } from "@casier/ui/components/page-stack";
import { StickyTabBar, TabSlider } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useOpenings } from "./application/use-openings";
import { toReview } from "./domain/openings";
import { CollectionsPanel } from "./ui/collections-panel";
import { DossiersPanel } from "./ui/dossiers-panel";
import { InvitationsPanel } from "./ui/invitations-panel";

const TABS = [
  { id: "dossiers", icon: LayoutGrid },
  { id: "collectes", icon: ClipboardList },
  { id: "invitations", icon: MailOpen },
] as const;
type Tab = (typeof TABS)[number]["id"];

const tabFromHash = (): Tab => TABS.find((t) => `#${t.id}` === window.location.hash)?.id ?? "dossiers";

export default function OpeningsPage() {
  const { t } = useTranslation(["suivi-ouvertures", "common"]);
  const { dossiers, setDossiers, collections, setCollections, invitations, setInvitations } = useOpenings();

  // Ce qui demande une action, affiché sur chaque onglet.
  const todo: Record<Tab, number> = {
    dossiers: dossiers.length,
    collectes: collections.filter((c) => !c.approved && toReview(c) > 0).length,
    invitations: invitations.filter((i) => i.status !== "envoyee").length,
  };

  // Onglet actif, repris de l'adresse (#collectes, #invitations) pour pouvoir y accéder par lien.
  const [tab, setTab] = useState<Tab>("dossiers");
  useEffect(() => {
    const sync = () => setTab(tabFromHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const changeTab = (next: Tab) => {
    setTab(next);
    history.replaceState(null, "", next === "dossiers" ? window.location.pathname : `#${next}`);
  };

  return (
    <PageStack>
      <div className="grid page-container gap-6 py-8">
        <h1 className="sr-only">{t("page.title")}</h1>

        <StickyTabBar>
          <Tabs value={tab} onValueChange={(v) => changeTab(v as Tab)}>
            <TabsList variant="line" className="h-auto w-full justify-start gap-6 rounded-none border-b p-0">
              {TABS.map(({ id, icon: Icon }) => (
                <TabsTrigger key={id} value={id} className="flex-none px-1 pb-3">
                  <Icon /> {t(`page.tabs.${id}`)}
                  {todo[id] > 0 && (
                    <span
                      title={t(`page.todo.${id}`, { count: todo[id] })}
                      className={cn("rounded-full px-1.5 text-[11px] leading-5 font-semibold tabular-nums", {
                        "bg-muted text-muted-foreground": id === "dossiers",
                        "bg-amber-500/15 text-amber-700 dark:text-amber-300": id !== "dossiers",
                      })}
                    >
                      {todo[id]}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </StickyTabBar>

        <TabSlider index={TABS.findIndex((x) => x.id === tab)} labels={TABS.map((x) => t(`page.tabs.${x.id}`))}>
          <DossiersPanel dossiers={dossiers} onChange={setDossiers} />
          <CollectionsPanel collections={collections} onChange={setCollections} />
          <InvitationsPanel invitations={invitations} onChange={setInvitations} />
        </TabSlider>
      </div>
    </PageStack>
  );
}
