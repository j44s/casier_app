"use client";

import { useServices } from "@casier/account/lib/access-store";
import { useCurrentCompany } from "@casier/account/lib/current-company";
import type { Rights } from "@casier/core/services";
import { PageStack } from "@casier/ui/components/page-stack";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { ArticlesTab } from "./ui/articles-tab";

/**
 * Écran « Articles » (espace entreprise) : base article de l'entreprise ouverte (produits et prestations,
 * prix unitaire HT, taux de TVA, unité, actif / inactif). Les droits du service `articles` sont lus ici et
 * passés à `ArticlesTab` (réutilisable sans appeler `can`).
 */
export default function ArticlesPage() {
  const { t } = useTranslation(["articles", "common"]);
  const company = useCurrentCompany();
  const { can } = useServices();
  const [read, create, update, del] = can([
    ["articles", "read"],
    ["articles", "create"],
    ["articles", "update"],
    ["articles", "delete"],
  ]);
  const rights: Rights = { read, create, update, delete: del };

  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <h1 className="sr-only">{t("page.title")}</h1>

        <ArticlesTab key={company.id} rights={rights} />
      </div>
    </PageStack>
  );
}
