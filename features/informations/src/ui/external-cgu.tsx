"use client";

import { Check, ExternalLink } from "lucide-react";

import { Button } from "@casier/ui/components/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@casier/ui/components/card";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { CGU_POINTS, CGU_UPDATED_AT, CGU_URL } from "../domain/legal";
import { DocumentHeader } from "./legal-document";

/** Conditions générales d'utilisation : résumé, puis lien vers le site qui les publie (nouvel onglet). */
export function ExternalCgu() {
  const { t } = useTranslation(["informations", "common"]);
  return (
    <div className="grid max-w-3xl gap-6">
      <DocumentHeader updatedAt={CGU_UPDATED_AT} />
      <Card>
        <CardHeader>
          <CardTitle>{t("cgu.title")}</CardTitle>
          <CardDescription>{t("cgu.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2.5">
            {CGU_POINTS.map((id) => (
              <li key={id} className="flex gap-2.5 text-sm">
                <Check className="text-primary mt-0.5 size-4 shrink-0" />
                <span>{t(`cgu.points.${id}`)}</span>
              </li>
            ))}
          </ul>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-xs">{t("cgu.external")}</p>
          <Button
            nativeButton={false}
            render={<a href={CGU_URL} target="_blank" rel="noopener noreferrer" />}
            className="print:hidden"
          >
            {t("cgu.read")} <ExternalLink />
            <span className="sr-only">{t("cgu.newTab")}</span>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
