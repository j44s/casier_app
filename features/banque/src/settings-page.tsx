"use client";

import { ArrowLeft, CreditCard, Landmark, WalletCards } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useServices } from "@casier/account/lib/access-store";
import { Button } from "@casier/ui/components/button";
import { PageStack } from "@casier/ui/components/page-stack";
import { StickyTabBar, TabSlider } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useBanque } from "./application/use-banque";
import { BanksTab } from "./ui/settings/banks-tab";
import { IbansTab } from "./ui/settings/ibans-tab";
import { PaymentsTab } from "./ui/settings/payments-tab";

const TABS = [
  { id: "banques", label: "banks", icon: Landmark },
  { id: "iban", label: "ibans", icon: WalletCards },
  { id: "paiements", label: "payments", icon: CreditCard },
] as const;
type Tab = (typeof TABS)[number]["id"];

const tabFromHash = (): Tab => TABS.find((t) => `#${t.id}` === window.location.hash)?.id ?? "banques";

/**
 * Gestion des banques de l'entreprise (espace entreprise), en onglets comme les autres réglages : connexions
 * bancaires, IBAN des fournisseurs, réglages des paiements.
 */
export default function BanqueSettingsPage() {
  const { t } = useTranslation("banque");
  const { can } = useServices();
  const [canCreate, canUpdate, canDelete] = can([
    ["banque", "create"],
    ["banque", "update"],
    ["banque", "delete"],
  ]);
  const bank = useBanque();
  const [tab, setTab] = useState<Tab>("banques");
  useEffect(() => {
    const sync = () => setTab(tabFromHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const changeTab = (next: Tab) => {
    setTab(next);
    history.replaceState(null, "", next === "banques" ? window.location.pathname : `#${next}`);
  };
  const labels = TABS.map((x) => t(`settings.tabs.${x.label}`));

  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <h1 className="sr-only">{t("settings.title")}</h1>
        <div className="flex items-center">
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/banque" />}>
            <ArrowLeft /> {t("settings.back")}
          </Button>
        </div>

        <StickyTabBar>
          <Tabs value={tab} onValueChange={(v) => changeTab(v as Tab)}>
            <TabsList
              variant="line"
              className="h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b p-0"
            >
              {TABS.map(({ id, icon: Icon }, i) => (
                <TabsTrigger key={id} value={id} className="flex-none px-1 pb-3">
                  <Icon /> {labels[i]}
                  {id === "banques" && bank.connections.length > 0 && (
                    <span className="bg-muted text-muted-foreground rounded-full px-1.5 text-[11px] leading-5 font-semibold tabular-nums">
                      {bank.connections.length}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </StickyTabBar>

        <TabSlider index={TABS.findIndex((x) => x.id === tab)} labels={labels}>
          <BanksTab canCreate={canCreate} canUpdate={canUpdate} canDelete={canDelete} />
          <IbansTab canEdit={canUpdate} />
          <PaymentsTab canEdit={canUpdate} />
        </TabSlider>
      </div>
    </PageStack>
  );
}
