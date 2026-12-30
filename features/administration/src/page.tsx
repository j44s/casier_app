"use client";

import { Building2, Contact as ContactIcon, Users } from "lucide-react";
import { useEffect, useState } from "react";

import { PageStack } from "@casier/ui/components/page-stack";
import { StickyTabBar, TabSlider } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useAdministration } from "./application/use-administration";
import { CollaboratorsPanel } from "./ui/collaborators-panel";
import { CompaniesPanel } from "./ui/companies-panel";
import { ContactsPanel } from "./ui/contacts-panel";

const TABS = [
  { id: "entreprises", icon: Building2 },
  { id: "utilisateurs", icon: Users },
  { id: "contacts", icon: ContactIcon },
] as const;
type Tab = (typeof TABS)[number]["id"];

const tabFromHash = (): Tab => TABS.find((x) => `#${x.id}` === window.location.hash)?.id ?? "entreprises";

export default function AdministrationPage() {
  const { t } = useTranslation("administration");
  const { companies, setCompanies, collaborators, setCollaborators, contacts, setContacts } = useAdministration();
  const counts: Record<Tab, number> = {
    entreprises: companies.length,
    utilisateurs: collaborators.length,
    contacts: contacts.length,
  };

  // Onglet actif, repris de l'adresse (#utilisateurs, #contacts) pour pouvoir y accéder par lien.
  const [tab, setTab] = useState<Tab>("entreprises");
  useEffect(() => {
    const sync = () => setTab(tabFromHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const changeTab = (next: Tab) => {
    setTab(next);
    history.replaceState(null, "", next === "entreprises" ? window.location.pathname : `#${next}`);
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
                  <Icon /> {t(`tabs.${id}`)}
                  <span className="bg-muted text-muted-foreground rounded-full px-1.5 text-[11px] leading-5 font-semibold tabular-nums">
                    {counts[id]}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </StickyTabBar>

        <TabSlider index={TABS.findIndex((x) => x.id === tab)} labels={TABS.map((x) => t(`tabs.${x.id}`))}>
          <CompaniesPanel companies={companies} onChange={setCompanies} />
          <CollaboratorsPanel collaborators={collaborators} onChange={setCollaborators} />
          <ContactsPanel contacts={contacts} onChange={setContacts} />
        </TabSlider>
      </div>
    </PageStack>
  );
}
