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
  const rights: Rights = {
    read: can("articles", "read"),
    create: can("articles", "create"),
    update: can("articles", "update"),
    delete: can("articles", "delete"),
  };

  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">{t("page.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("page.description", { company: company.name })}</p>
        </div>

        <ArticlesTab key={company.id} rights={rights} />
      </div>
    </PageStack>
  );
}
