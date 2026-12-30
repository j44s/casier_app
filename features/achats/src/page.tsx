"use client";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { PageStack } from "@casier/ui/components/page-stack";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { PurchaseInvoicesTab } from "./ui/purchase-invoices-tab";

/**
 * Achats de l'entreprise courante (espace entreprise) : factures fournisseurs (lecture, l'écran ne rédige rien,
 * une facture d'achat vient d'un dépôt de fichier). Les fournisseurs sont gérés via `@casier/tiers` et l'explorateur
 * de documents.
 */
export default function AchatsPage() {
  const { t } = useTranslation(["achats", "common"]);
  const company = useCurrentCompany();

  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">{t("page.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("page.description", { company: company.name })}</p>
        </div>

        <PurchaseInvoicesTab />
      </div>
    </PageStack>
  );
}
