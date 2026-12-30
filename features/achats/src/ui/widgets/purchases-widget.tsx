"use client";

import { ShoppingCart } from "lucide-react";
import Link from "next/link";

import { formatEuros, formatEurosCompact } from "@casier/core/amount";
import { AmountCard } from "@casier/ui/custom/amount-card";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { useWidgetSize, widgetVariant } from "@casier/ui/widgets/widget-size";

import { usePurchasesToPay } from "../../application/use-purchases-to-pay";
// Déclare l'espace de noms du paquet à l'application, qui affiche ce widget sur l'accueil.
import type {} from "../../i18n/messages";

/** Widget de l'accueil « Achats » : montant restant à payer. */
export function PurchasesWidget() {
  // Case basse : une seule ligne (ou empilée si étroite), sans légende.
  const compact = widgetVariant(useWidgetSize(), { compact: { maxHeight: 150 } }, "full") === "compact";
  const { t } = useTranslation("achats");
  const locale = useLocale();
  const value = usePurchasesToPay();
  return (
    <AmountCard
      icon={ShoppingCart}
      tone="red"
      label={t("widgets.purchases.title")}
      amount={formatEuros(value, locale)}
      compactAmount={formatEurosCompact(value, locale)}
      compact={compact}
      caption={t("widgets.purchases.caption")}
      href="/achats"
      link={Link}
    />
  );
}
