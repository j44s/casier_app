"use client";

import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@casier/ui/components/card";
import { Switch } from "@casier/ui/components/switch";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { useCookieConsent } from "../application/use-cookie-consent";
import { COOKIE_CATEGORIES } from "../domain/legal";

/** Réglage du consentement : un interrupteur par catégorie, « Tout refuser » / « Tout accepter ». */
export function CookieSettings() {
  const { t } = useTranslation(["informations", "common"]);
  const locale = useLocale();
  const { consent, acceptAll, refuseAll, set } = useCookieConsent();
  const saved = () => toast.success(t("cookies.settings.saved"));

  return (
    <Card id="cookies-reglage" className="scroll-mt-30">
      <CardHeader>
        <CardTitle>{t("cookies.settings.title")}</CardTitle>
        <CardDescription>
          {consent
            ? t("cookies.settings.decidedAt", {
                date: new Date(consent.decidedAt).toLocaleString(locale, { dateStyle: "long", timeStyle: "short" }),
              })
            : t("cookies.settings.undecided")}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {COOKIE_CATEGORIES.map((category) => {
          const checked = category.required || (consent?.[category.id] ?? false);
          const labelId = `cookie-${category.id}`;
          return (
            <div key={category.id} className="flex items-start justify-between gap-4">
              <div className="grid gap-0.5">
                <span id={labelId} className="text-sm font-medium">
                  {t(`cookies.settings.categories.${category.id}.title`)}
                </span>
                <span className="text-muted-foreground text-sm">
                  {t(`cookies.settings.categories.${category.id}.description`)}
                </span>
              </div>
              {category.required ? (
                <span className="text-muted-foreground shrink-0 text-xs font-medium">
                  {t("cookies.settings.alwaysOn")}
                </span>
              ) : (
                <Switch
                  aria-labelledby={labelId}
                  checked={checked}
                  onCheckedChange={(value) => {
                    set(category.id, value);
                    saved();
                  }}
                  className="mt-0.5"
                />
              )}
            </div>
          );
        })}
      </CardContent>
      <CardFooter className="flex flex-wrap justify-end gap-2 print:hidden">
        <Button
          variant="outline"
          onClick={() => {
            refuseAll();
            saved();
          }}
        >
          {t("cookies.settings.refuseAll")}
        </Button>
        <Button
          onClick={() => {
            acceptAll();
            saved();
          }}
        >
          {t("cookies.settings.acceptAll")}
        </Button>
      </CardFooter>
    </Card>
  );
}
