"use client";

import { PageStack } from "@casier/ui/components/page-stack";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { ErasureCard } from "./ui/erasure-card";
import { ExportCard } from "./ui/export-card";

/** Données personnelles (RGPD) : export de toutes ses données et droit à l'oubli. */
export default function PersonalDataPage() {
  const { t } = useTranslation(["donnees-personnelles", "common"]);
  return (
    <PageStack>
      <div className="grid page-container gap-6 py-8">
        <div className="grid gap-1">
          <h1 className="text-2xl font-bold tracking-tight">{t("page.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("page.description")}</p>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <ExportCard />
          <ErasureCard />
        </div>
      </div>
    </PageStack>
  );
}
