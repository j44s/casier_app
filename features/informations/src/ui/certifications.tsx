"use client";

import { BadgeCheck } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@casier/ui/components/card";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { CERTIFICATIONS } from "../domain/legal";
import { longDate } from "./legal-document";

/** Certifications de l'application : une carte par certification (icône générique, pas de logo de marque). */
export function Certifications() {
  const { t } = useTranslation(["informations", "common"]);
  const locale = useLocale();
  return (
    <div className="grid gap-6">
      <p className="text-muted-foreground max-w-3xl text-sm">{t("certifications.intro")}</p>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CERTIFICATIONS.map((c) => (
          <li key={c.id}>
            <Card className="h-full">
              <CardHeader className="flex items-start gap-3">
                <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-lg">
                  <BadgeCheck className="size-5" />
                </span>
                <div className="grid gap-1">
                  <CardTitle>{t(`certifications.items.${c.id}.title`)}</CardTitle>
                  <CardDescription className="font-medium">{c.standard}</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3">
                <p className="text-muted-foreground text-sm">{t(`certifications.items.${c.id}.description`)}</p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
                  <dt className="text-muted-foreground">{t("certifications.since")}</dt>
                  <dd className="text-right font-medium">{longDate(c.since, locale)}</dd>
                  <dt className="text-muted-foreground">{t("certifications.validUntil")}</dt>
                  <dd className="text-right font-medium">{longDate(c.validUntil, locale)}</dd>
                </dl>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
