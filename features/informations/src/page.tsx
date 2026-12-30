"use client";

import { ArrowRight, BadgeCheck, Cookie, FileText, ScrollText, UserLock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useServices } from "@casier/account/lib/access-store";
import { useProfile } from "@casier/account/lib/profile-store";
import { canOpenRoute } from "@casier/core/routes";
import { Button } from "@casier/ui/components/button";
import { PageStack } from "@casier/ui/components/page-stack";
import { StickyTabBar, TabSlider } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { DEFAULT_TAB, LEGAL_TABS, type LegalTab, tabFromHash } from "./domain/legal";
import { Certifications } from "./ui/certifications";
import { CookieSettings } from "./ui/cookie-settings";
import { ExternalCgu } from "./ui/external-cgu";
import { LegalDocumentView } from "./ui/legal-document";

const ICONS = {
  mentions: FileText,
  cgu: ScrollText,
  donnees: UserLock,
  cookies: Cookie,
  certifications: BadgeCheck,
} satisfies Record<LegalTab, unknown>;

/**
 * Informations légales (espace utilisateur, ouvert à tous les rôles) : mentions légales, CGU (site externe),
 * politique des données personnelles, cookies (avec le réglage du consentement) et certifications.
 * L'onglet est dans l'adresse (`#cookies`…), pour y renvoyer depuis la connexion ou le menu de l'avatar.
 */
export default function InformationsPage() {
  const { t } = useTranslation(["informations", "common"]);
  const { profile } = useProfile();
  const { can } = useServices();
  // L'écran « Données personnelles » (export, droit à l'oubli) n'est pas ouvert à tous (invité).
  const personalData = canOpenRoute("/donnees-personnelles", profile.role, (s) => can(s));

  const [tab, setTab] = useState<LegalTab>(DEFAULT_TAB);
  useEffect(() => {
    const sync = () => setTab(tabFromHash(window.location.hash));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const changeTab = (next: LegalTab) => {
    setTab(next);
    history.replaceState(null, "", next === DEFAULT_TAB ? window.location.pathname : `#${next}`);
  };

  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">{t("page.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("page.description")}</p>
        </div>

        <StickyTabBar>
          <Tabs value={tab} onValueChange={(v) => changeTab(v as LegalTab)} className="print:hidden">
            <TabsList
              variant="line"
              className="h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b p-0"
            >
              {LEGAL_TABS.map((id) => {
                const Icon = ICONS[id];
                return (
                  <TabsTrigger key={id} value={id} className="flex-none px-1 pb-3">
                    <Icon /> {t(`tabs.${id}`)}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
        </StickyTabBar>

        <TabSlider index={LEGAL_TABS.indexOf(tab)} labels={LEGAL_TABS.map((id) => t(`tabs.${id}`))}>
          <LegalDocumentView id="mentions" visible={tab === "mentions"} />
          <ExternalCgu />
          <LegalDocumentView id="donnees" visible={tab === "donnees"}>
            {personalData && (
              <div className="bg-muted/50 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 print:hidden">
                <div className="grid gap-0.5">
                  <p className="text-sm font-medium">{t("donnees.link.title")}</p>
                  <p className="text-muted-foreground text-sm">{t("donnees.link.description")}</p>
                </div>
                <Button variant="outline" nativeButton={false} render={<Link href="/donnees-personnelles" />}>
                  {t("donnees.link.action")} <ArrowRight />
                </Button>
              </div>
            )}
          </LegalDocumentView>
          <LegalDocumentView id="cookies" visible={tab === "cookies"}>
            <CookieSettings />
          </LegalDocumentView>
          <Certifications />
        </TabSlider>
      </div>
    </PageStack>
  );
}
