"use client";

import { Building2, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";

import { useServices } from "@casier/account/lib/access-store";
import { useProfile } from "@casier/account/lib/profile-store";
import { isStaff } from "@casier/core/roles";
import { PageStack } from "@casier/ui/components/page-stack";
import { StickyTabBar, TabSlider } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useMessagerie } from "./application/use-messagerie";
import { CabinetInbox } from "./ui/cabinet-inbox";
import { PreferencesPanel } from "./ui/preferences-panel";

const TABS = [
  { id: "entreprises", icon: Building2 },
  { id: "reglages", icon: SlidersHorizontal },
] as const;
type Tab = (typeof TABS)[number]["id"];

const tabFromHash = (): Tab => TABS.find((t) => `#${t.id}` === window.location.hash)?.id ?? "entreprises";

/**
 * Messagerie de l'espace utilisateur :
 * - « Toutes les entreprises » (collaborateurs seulement, premier onglet) : les conversations de toutes
 *   les entreprises, vues du cabinet ;
 * - « Réglages » : affichage des conversations, pour tous (seul contenu sans le rôle collaborateur).
 */
export default function MessagerieSettingsPage() {
  const { t } = useTranslation("messagerie");
  const { profile } = useProfile();
  // Onglet « Toutes les entreprises » : service réservé aux collaborateurs, accordé ou non à chacun.
  const { can } = useServices();
  const staff = isStaff(profile.role) && can("messagerie-cabinet");
  const { unreadCount } = useMessagerie({ perspective: "cabinet" });

  // Onglet actif, repris de l'adresse (#reglages) pour pouvoir y accéder par lien.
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
        <h1 className="sr-only">{t("title")}</h1>

        {staff ? (
          <>
            <StickyTabBar>
              <Tabs value={tab} onValueChange={(v) => changeTab(v as Tab)}>
                <TabsList variant="line" className="h-auto w-full justify-start gap-6 rounded-none border-b p-0">
                  {TABS.map(({ id, icon: Icon }) => (
                    <TabsTrigger key={id} value={id} className="flex-none px-1 pb-3">
                      <Icon /> {t(`settings.tabs.${id}`)}
                      {id === "entreprises" && unreadCount > 0 && (
                        <span
                          title={t("settings.unread", { count: unreadCount })}
                          className="bg-primary text-primary-foreground rounded-full px-1.5 text-[11px] leading-5 font-semibold tabular-nums"
                        >
                          {unreadCount}
                        </span>
                      )}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </StickyTabBar>

            <TabSlider
              index={TABS.findIndex((t) => t.id === tab)}
              labels={TABS.map(({ id }) => t(`settings.tabs.${id}`))}
            >
              <CabinetInbox />
              <PreferencesPanel />
            </TabSlider>
          </>
        ) : (
          // Sans le rôle collaborateur : les réglages seuls, quelle que soit l'adresse.
          <PreferencesPanel />
        )}
      </div>
    </PageStack>
  );
}
