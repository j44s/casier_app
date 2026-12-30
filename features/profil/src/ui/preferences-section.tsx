"use client";

import { toast } from "sonner";

import type { Profile } from "@casier/account/lib/profile-store";
import { isLocale, LOCALE_NAMES, LOCALES } from "@casier/core/i18n";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Switch } from "@casier/ui/components/switch";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { Row, Section } from "./section";

/** Langues proposées, chacune dans sa propre langue (« Français », « English »). */
const LANGUAGE_ITEMS = LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] }));

/** Langue et récapitulatif mensuel, enregistrés dès qu'ils changent. La langue s'applique aussitôt (ADR 0009). */
export function PreferencesSection({
  profile,
  onUpdate,
}: {
  profile: Profile;
  onUpdate: (patch: Partial<Profile>) => boolean;
}) {
  const { t, i18n } = useTranslation(["profil", "common"]);
  return (
    <Section title={t("preferences.title")} description={t("preferences.description")}>
      <div className="divide-y">
        <Row label={t("preferences.language")} description={t("preferences.languageDescription")}>
          <Select
            items={LANGUAGE_ITEMS}
            value={profile.language}
            onValueChange={(v) => {
              if (!v || !isLocale(v) || v === profile.language) return;
              onUpdate({ language: v });
              // Toast dans la nouvelle langue : le catalogue de la langue choisie, pas celui du rendu en cours.
              toast.success(i18n.getFixedT(v, "profil")("preferences.languageSaved"));
            }}
          >
            <SelectTrigger className="w-40" aria-label={t("preferences.language")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGE_ITEMS.map((l) => (
                <SelectItem key={l.value} value={l.value} lang={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Row>
        <Row label={t("preferences.monthlySummary")} description={t("preferences.monthlySummaryDescription")}>
          <Switch
            checked={profile.monthlySummary}
            aria-label={t("preferences.monthlySummaryLabel")}
            onCheckedChange={(on) => {
              onUpdate({ monthlySummary: on });
              toast.success(on ? t("preferences.monthlySummaryOn") : t("preferences.monthlySummaryOff"));
            }}
          />
        </Row>
      </div>
    </Section>
  );
}
