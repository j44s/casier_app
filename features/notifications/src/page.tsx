"use client";

import { Bell, Settings2 } from "lucide-react";
import { useEffect, useState } from "react";

import { PageStack } from "@casier/ui/components/page-stack";
import { StickyTabBar, TabSlider } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useNotifications } from "./application/use-notifications";
import { NotificationList } from "./ui/notification-list";
import { NotificationPreferencesPanel } from "./ui/notification-preferences-form";

type Tab = "liste" | "preferences";
const tabFromHash = (): Tab => (window.location.hash === "#preferences" ? "preferences" : "liste");

/** Notifications : la liste (filtres, détail, actions) et les préférences (types × canaux, e-mails, entreprises). */
export default function NotificationsPage() {
  const { t } = useTranslation("notifications");
  const { unreadCount } = useNotifications();
  // Onglet actif, repris de l'adresse (#preferences) pour pouvoir y accéder par lien.
  const [tab, setTab] = useState<Tab>("liste");
  useEffect(() => {
    const sync = () => setTab(tabFromHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const changeTab = (next: Tab) => {
    setTab(next);
    history.replaceState(null, "", next === "preferences" ? "#preferences" : window.location.pathname);
  };

  return (
    <PageStack>
      <div className="grid page-container gap-6 pt-8">
        <h1 className="sr-only">{t("title")}</h1>

        <StickyTabBar>
          <Tabs value={tab} onValueChange={(v) => changeTab(v as Tab)}>
            <TabsList variant="line" className="h-auto w-full justify-start gap-6 rounded-none border-b p-0">
              <TabsTrigger value="liste" className="flex-none px-1 pb-3">
                <Bell /> {t("tabs.list")}
                {unreadCount > 0 && (
                  <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-[11px] leading-5 font-semibold tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="preferences" className="flex-none px-1 pb-3">
                <Settings2 /> {t("tabs.preferences")}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </StickyTabBar>

        <TabSlider index={tab === "liste" ? 0 : 1} labels={[t("tabs.list"), t("tabs.preferences")]}>
          <NotificationList />
          <NotificationPreferencesPanel />
        </TabSlider>
      </div>
    </PageStack>
  );
}
