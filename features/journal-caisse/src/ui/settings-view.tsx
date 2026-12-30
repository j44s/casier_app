"use client";

import { ArrowLeft, Circle, CircleCheck, Info, LayoutGrid, Store, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Alert, AlertDescription } from "@casier/ui/components/alert";
import { Button } from "@casier/ui/components/button";
import { StickyTabBar, TabSlider } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useCashJournal } from "../application/use-cash-journal";
import { type SetupRequirement, setupStatus } from "../domain/cash-journal";
import { CategoriesTab } from "./settings/categories-tab";
import { PaymentMethodsTab } from "./settings/payment-methods-tab";
import { RegistersTab } from "./settings/registers-tab";

const REQUIREMENT_TAB: Record<SetupRequirement, Tab> = {
  register: "registers",
  category: "categories",
  cashPayment: "paymentMethods",
  cardPayment: "paymentMethods",
};

const TABS = [
  { id: "registers", icon: Store },
  { id: "categories", icon: LayoutGrid },
  { id: "paymentMethods", icon: Wallet },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Page Paramètres du journal de caisse : Caisses, Catégories et Moyens de paiement. */
export function CashJournalSettingsView() {
  const { t } = useTranslation(["journal-caisse", "common"]);
  const { state } = useCashJournal();
  const setup = setupStatus(state);
  const [tab, setTab] = useState<Tab>("registers");

  return (
    <div className="grid gap-6">
      <div className="flex items-start gap-3">
        <Button
          variant="outline"
          size="icon"
          aria-label={t("settings.back")}
          nativeButton={false}
          render={<Link href="/journal-caisse" />}
          className="mt-0.5 shrink-0"
        >
          <ArrowLeft />
        </Button>
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">{t("settings.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("settings.description")}</p>
        </div>
      </div>

      {!setup.complete && (
        <Alert className="bg-muted/50 border-transparent">
          <Info className="text-muted-foreground" />
          <AlertDescription className="grid gap-2">
            <span>{t("settings.setupIncomplete")}</span>
            <div className="flex flex-wrap gap-2">
              {setup.checks.map(({ id, ok }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(REQUIREMENT_TAB[id])}
                  className="bg-background hover:bg-accent inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors"
                >
                  {ok ? (
                    <CircleCheck className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="text-muted-foreground size-3.5 shrink-0" />
                  )}
                  <span className={cn({ "text-muted-foreground line-through decoration-1": ok })}>
                    {t(`welcome.requirements.${id}`)}
                  </span>
                </button>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      <StickyTabBar>
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
          <TabsList
            variant="line"
            className="h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b p-0"
          >
            {TABS.map(({ id, icon: Icon }) => (
              <TabsTrigger key={id} value={id} className="flex-none px-1 pb-3">
                <Icon /> {t(`settings.tabs.${id}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </StickyTabBar>

      <TabSlider index={TABS.findIndex((x) => x.id === tab)} labels={TABS.map((x) => t(`settings.tabs.${x.id}`))}>
        <RegistersTab />
        <CategoriesTab />
        <PaymentMethodsTab />
      </TabSlider>
    </div>
  );
}
