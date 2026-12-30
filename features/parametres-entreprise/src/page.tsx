"use client";

import { Building2, Inbox, KeyRound, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useServices } from "@casier/account/lib/access-store";
import { useCurrentCompany } from "@casier/account/lib/current-company";
import { PageStack } from "@casier/ui/components/page-stack";
import { Skeleton } from "@casier/ui/components/skeleton";
import { StickyTabBar, TabSlider } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useCompanySettings } from "./application/use-company-settings";
import { missingFields } from "./domain/validation";
import { CollectTab } from "./ui/collect-tab";
import { CompanyTab } from "./ui/company-tab";
import { GuestsTab } from "./ui/guests-tab";
import { OwnersTab } from "./ui/owners-tab";

import { cn } from "@casier/ui/lib/utils";

/** Onglets, dans l'ordre (libellés : `tabs.<id>`). */
const TABS = [
  { id: "entreprise", icon: Building2 },
  { id: "collecte", icon: Inbox },
  { id: "proprietaires", icon: KeyRound },
  { id: "invites", icon: UsersRound },
] as const;
type Tab = (typeof TABS)[number]["id"];

const tabFromHash = (): Tab => TABS.find((t) => `#${t.id}` === window.location.hash)?.id ?? "entreprise";

/**
 * Paramètres de l'entreprise courante (espace entreprise), en quatre onglets :
 * - Entreprise : fiche par sections (identité, coordonnées, fiscalité, banque, statut), modifiées dans un panneau ;
 * - Collecte et classement : adresse de collecte, imprimante virtuelle, renommage et classement automatiques ;
 * - Propriétaires : associés et gérants du coffre ;
 * - Invités : accès limités dans le temps.
 */
export default function ParametresEntreprisePage() {
  const { t } = useTranslation(["parametres-entreprise", "common"]);
  const company = useCurrentCompany();
  const { can } = useServices();
  const canEdit = can("parametres-entreprise", "update");
  const canCreate = can("parametres-entreprise", "create");
  const canDelete = can("parametres-entreprise", "delete");
  const { settings, update, newToken } = useCompanySettings(company.id);

  const [tab, setTab] = useState<Tab>("entreprise");
  useEffect(() => {
    const sync = () => setTab(tabFromHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const changeTab = (next: Tab) => {
    setTab(next);
    history.replaceState(null, "", next === "entreprise" ? window.location.pathname : `#${next}`);
  };

  const counts: Partial<Record<Tab, number>> = settings
    ? {
        entreprise: missingFields(settings.info).length,
        proprietaires: settings.owners.length,
        invites: settings.guests.length,
      }
    : {};

  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">{t("page.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("page.description", { company: company.name })}</p>
        </div>

        <StickyTabBar>
          <Tabs value={tab} onValueChange={(v) => changeTab(v as Tab)}>
            <TabsList
              variant="line"
              className="h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b p-0"
            >
              {TABS.map(({ id, icon: Icon }) => (
                <TabsTrigger key={id} value={id} className="flex-none px-1 pb-3">
                  <Icon /> {t(`tabs.${id}`)}
                  {counts[id] ? (
                    <span
                      className={cn({
                        "rounded-full bg-amber-500/15 px-1.5 text-[11px] leading-5 font-semibold text-amber-700 tabular-nums dark:text-amber-400":
                          id === "entreprise",
                        "bg-muted text-muted-foreground rounded-full px-1.5 text-[11px] leading-5 font-semibold tabular-nums":
                          id !== "entreprise",
                      })}
                      title={id === "entreprise" ? t("page.missingBadge") : undefined}
                    >
                      {counts[id]}
                    </span>
                  ) : null}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </StickyTabBar>

        {!settings ? (
          <div className="grid gap-6">
            <Skeleton className="h-32 rounded-xl" />
            <div className="grid gap-6 xl:grid-cols-2">
              <Skeleton className="h-52 rounded-xl" />
              <Skeleton className="h-52 rounded-xl" />
            </div>
          </div>
        ) : (
          <TabSlider index={TABS.findIndex((x) => x.id === tab)} labels={TABS.map(({ id }) => t(`tabs.${id}`))}>
            <CompanyTab
              key={`info-${company.id}`}
              info={settings.info}
              canEdit={canEdit}
              onSave={(info) => update((s) => ({ ...s, info }))}
            />
            <CollectTab
              key={`collect-${company.id}`}
              collect={settings.collect}
              canEdit={canEdit}
              newToken={newToken}
              onSave={(collect, message) => {
                update((s) => ({ ...s, collect }));
                toast.success(message);
              }}
            />
            <OwnersTab
              key={`owners-${company.id}`}
              owners={settings.owners}
              companyId={company.id}
              canEdit={canEdit}
              canCreate={canCreate}
              canDelete={canDelete}
              onChange={(owners) => update((s) => ({ ...s, owners }))}
            />
            <GuestsTab
              key={`guests-${company.id}`}
              guests={settings.guests}
              companyName={company.name}
              canEdit={canEdit}
              canCreate={canCreate}
              canDelete={canDelete}
              onChange={(guests) => update((s) => ({ ...s, guests }))}
            />
          </TabSlider>
        )}
      </div>
    </PageStack>
  );
}
