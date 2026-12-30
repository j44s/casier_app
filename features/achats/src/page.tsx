"use client";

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

  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <h1 className="sr-only">{t("page.title")}</h1>

        <PurchaseInvoicesTab />
      </div>
    </PageStack>
  );
}
