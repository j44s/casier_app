"use client";

import { ShieldCheck, Star, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useProfile } from "@casier/account/lib/profile-store";
import { roleLabel } from "@casier/core/roles";
import { isValidEmail } from "@casier/core/validation";
import { PageStack } from "@casier/ui/components/page-stack";
import { StickyTabBar, TabSlider } from "@casier/ui/components/tab-slider";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { isValidPhone } from "./domain/profile";
import { AccessPanel } from "./ui/access-panel";
import { EditableSection } from "./ui/editable-section";
import { FavoriteCompanyPanel } from "./ui/favorite-company-panel";
import { PreferencesSection } from "./ui/preferences-section";
import { ProfileHero } from "./ui/profile-hero";
import { ProfileSummary } from "./ui/profile-summary";
import { SecuritySection } from "./ui/security-section";
import { TwoFactorSection } from "./ui/two-factor-section";

type Tab = "profil" | "entreprise" | "acces";
const TAB_HASH: Record<Exclude<Tab, "profil">, string> = {
  entreprise: "#entreprise-favorite",
  acces: "#mes-acces",
};
const tabFromHash = (): Tab => {
  if (window.location.hash === TAB_HASH.entreprise) return "entreprise";
  if (window.location.hash === TAB_HASH.acces) return "acces";
  return "profil";
};

export default function ProfilePage() {
  const { t } = useTranslation(["profil", "common"]);
  const locale = useLocale();
  const { profile, update } = useProfile();
  // Onglet actif, repris de l'adresse (#entreprise-favorite) pour pouvoir y accéder par lien.
  const [tab, setTab] = useState<Tab>("profil");
  useEffect(() => {
    const sync = () => setTab(tabFromHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const changeTab = (next: Tab) => {
    setTab(next);
    history.replaceState(null, "", next === "profil" ? window.location.pathname : TAB_HASH[next]);
  };
  const tabIndex = tab === "profil" ? 0 : tab === "entreprise" ? 1 : 2;
  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <h1 className="sr-only">{t("title")}</h1>

        <StickyTabBar>
          <Tabs value={tab} onValueChange={(v) => changeTab(v as Tab)}>
            <TabsList
              variant="line"
              className="h-auto w-full justify-start gap-4 overflow-x-auto rounded-none border-b p-0 sm:gap-6"
            >
              <TabsTrigger value="profil" className="flex-none px-1 pb-3">
                <UserRound /> {t("tabs.profile")}
              </TabsTrigger>
              <TabsTrigger value="entreprise" className="flex-none px-1 pb-3">
                <Star /> {t("tabs.favorite")}
              </TabsTrigger>
              <TabsTrigger value="acces" className="flex-none px-1 pb-3">
                <ShieldCheck /> {t("tabs.access")}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </StickyTabBar>

        <TabSlider index={tabIndex} labels={[t("tabs.profile"), t("tabs.favorite"), t("tabs.access")]}>
          <div className="grid content-start gap-6">
            <ProfileHero profile={profile} onUpdate={update} />

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="grid gap-6">
                <EditableSection
                  title={t("personal.title")}
                  description={t("personal.description")}
                  view={[
                    { label: t("fields.firstName"), value: profile.firstName },
                    { label: t("fields.lastName"), value: profile.lastName },
                    { label: t("fields.role"), value: roleLabel(profile.role, locale) },
                    { label: t("fields.jobTitle"), value: profile.jobTitle },
                  ]}
                  fields={[
                    { key: "firstName", label: t("fields.firstName"), required: true, autoComplete: "given-name" },
                    { key: "lastName", label: t("fields.lastName"), required: true, autoComplete: "family-name" },
                    { key: "jobTitle", label: t("fields.jobTitle"), autoComplete: "organization-title" },
                  ]}
                  profile={profile}
                  onSave={(patch) => update(patch)}
                />

                <EditableSection
                  title={t("contact.title")}
                  description={t("contact.description")}
                  view={[
                    { label: t("fields.email"), value: profile.email },
                    { label: t("fields.phone"), value: profile.phone },
                  ]}
                  fields={[
                    {
                      key: "email",
                      label: t("fields.email"),
                      required: true,
                      type: "email",
                      autoComplete: "email",
                      validate: (v) => (isValidEmail(v) ? undefined : t("common:validation.email")),
                      hint: t("contact.emailHint"),
                    },
                    {
                      key: "phone",
                      label: t("fields.phone"),
                      type: "tel",
                      autoComplete: "tel",
                      validate: (v) => (!v.trim() || isValidPhone(v) ? undefined : t("contact.invalidPhone")),
                    },
                  ]}
                  profile={profile}
                  onSave={(patch, before) => {
                    update(patch);
                    if (patch.email && patch.email !== before.email)
                      toast.info(t("contact.confirmEmail"), {
                        description: t("contact.confirmEmailSent", { email: patch.email }),
                      });
                  }}
                />

                <PreferencesSection profile={profile} onUpdate={update} />

                <SecuritySection
                  profile={profile}
                  onPasswordChanged={() => update({ passwordChangedAt: new Date().toISOString() })}
                />

                <TwoFactorSection phone={profile.phone} />
              </div>

              <ProfileSummary profile={profile} />
            </div>
          </div>

          <FavoriteCompanyPanel />

          <AccessPanel profile={profile} />
        </TabSlider>
      </div>
    </PageStack>
  );
}
