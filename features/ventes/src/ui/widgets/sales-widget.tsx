"use client";

import { Euro } from "lucide-react";
import Link from "next/link";

import { formatEuros, formatEurosCompact } from "@casier/core/amount";
import { AmountCard } from "@casier/ui/custom/amount-card";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { useWidgetSize, widgetVariant } from "@casier/ui/widgets/widget-size";

import { useSalesToCollect } from "../../application/use-sales-to-collect";
// Déclare l'espace de noms du paquet à l'application, qui affiche ce widget sur l'accueil.
import type {} from "../../i18n/messages";
import { SALES_ROUTES } from "../../routes";

/** Widget de l'accueil « Ventes » : montant restant à encaisser. */
export function SalesWidget() {
  // Case basse : une seule ligne (ou empilée si étroite), sans légende.
  const compact = widgetVariant(useWidgetSize(), { compact: { maxHeight: 150 } }, "full") === "compact";
  const { t } = useTranslation("ventes");
  const locale = useLocale();
  const value = useSalesToCollect();
  return (
    <AmountCard
      icon={Euro}
      tone="emerald"
      label={t("widgets.sales.title")}
      amount={formatEuros(value, locale)}
      compactAmount={formatEurosCompact(value, locale)}
      compact={compact}
      caption={t("widgets.sales.caption")}
      href={SALES_ROUTES.list}
      link={Link}
    />
  );
}
