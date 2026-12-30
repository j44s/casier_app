"use client";

import { FileText, type LucideIcon, Receipt } from "lucide-react";
import type * as React from "react";
import { useEffect, useState } from "react";

import { useServices } from "@casier/account/lib/access-store";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { QuotesTab } from "@casier/devis/ui/quotes-tab";
import { InvoicesTab } from "@casier/factures/ui/invoices-tab";
import { PageStack } from "@casier/ui/components/page-stack";
import { StickyTabBar, TabSlider } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { type SalesService, useSalesRights } from "./application/use-sales-rights";
import { INVOICE_STATES, SALES_ROUTES } from "./routes";

/**
 * Onglets, dans l'ordre (libellés : `tabs.<id>`), chacun visible avec son service ;
 * l'adresse garde l'onglet ouvert (`#factures`).
 */
const TABS = [
  { id: "devis", icon: FileText, service: "devis" },
  { id: "factures", icon: Receipt, service: "factures" },
] as const satisfies readonly { id: string; icon: LucideIcon; service: SalesService }[];
type Tab = (typeof TABS)[number]["id"];

/**
 * Ventes de l'entreprise courante (espace entreprise). L'écran ne fait qu'assembler les modules, chacun dans son
 * paquet : devis (`@casier/devis`) et factures (`@casier/factures`). Chaque onglet n'est visible qu'avec son service
 * (`devis`, `factures`), dont il reçoit les droits.
 */
export default function VentesPage() {
  const { t } = useTranslation(["ventes", "common"]);
  const company = useCurrentCompany();
  const rights = {
    devis: useSalesRights("devis"),
    factures: useSalesRights("factures"),
  };
  const { can } = useServices();
  const tabs = TABS.filter((x) => can(x.service));
  const first = tabs[0]?.id ?? "devis";
  // Onglets visibles, en texte : l'onglet ouvert n'est recalculé que si cette liste change (droits).
  const visible = tabs.map((x) => x.id).join();

  const [tab, setTab] = useState<Tab>(first);
  // Filtre d'état des factures demandé par l'adresse (`?etat=a-encaisser`, lien de l'accueil), lu après l'hydratation.
  const [invoiceState, setInvoiceState] = useState<(typeof INVOICE_STATES)[keyof typeof INVOICE_STATES]>();
  useEffect(() => {
    const etat = new URLSearchParams(window.location.search).get("etat");
    if (etat && etat in INVOICE_STATES) setInvoiceState(INVOICE_STATES[etat as keyof typeof INVOICE_STATES]);
  }, []);
  useEffect(() => {
    // Onglet de l'adresse s'il est visible, sinon le premier visible.
    const ids = visible.split(",") as Tab[];
    const sync = () => setTab(ids.find((id) => `#${id}` === window.location.hash) ?? first);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [visible, first]);
  const changeTab = (next: Tab) => {
    setTab(next);
    const { pathname, search } = window.location;
    history.replaceState(null, "", `${pathname}${search}${next === first ? "" : `#${next}`}`);
  };
  const panels: Record<Tab, React.ReactNode> = {
    devis: (
      <QuotesTab
        key={`devis-${company.id}`}
        rights={rights.devis}
        createHref={SALES_ROUTES.newQuote}
        invoiceHref={SALES_ROUTES.newInvoice}
      />
    ),
    factures: (
      <InvoicesTab
        // Recréé quand le filtre de l'adresse est lu, pour partir de ce filtre.
        key={`factures-${company.id}-${invoiceState ?? "all"}`}
        rights={rights.factures}
        initialState={invoiceState}
        newInvoiceHref={SALES_ROUTES.newInvoice}
        newCreditHref={SALES_ROUTES.newCredit}
      />
    ),
  };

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
              {tabs.map(({ id, icon: Icon }) => (
                <TabsTrigger key={id} value={id} className="flex-none px-1 pb-3">
                  <Icon /> {t(`tabs.${id}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </StickyTabBar>

        <TabSlider index={tabs.findIndex((x) => x.id === tab)} labels={tabs.map(({ id }) => t(`tabs.${id}`))}>
          {tabs.map(({ id }) => panels[id])}
        </TabSlider>
      </div>
    </PageStack>
  );
}
