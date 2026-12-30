"use client";

import { Landmark } from "lucide-react";
import Link from "next/link";

import { formatEuros, formatEurosCompact } from "@casier/core/amount";
import { AmountCard } from "@casier/ui/custom/amount-card";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { useWidgetSize, widgetVariant } from "@casier/ui/widgets/widget-size";

import { useBankBalance } from "../../application/use-bank-balance";
// Déclare l'espace de noms du paquet à l'application, qui affiche ce widget sur l'accueil.
import type {} from "../../i18n/messages";

/** Widget de l'accueil « Comptes bancaires » : solde des comptes. */
export function BankAccountsWidget() {
  // Case basse : une seule ligne (ou empilée si étroite), sans légende.
  const compact = widgetVariant(useWidgetSize(), { compact: { maxHeight: 150 } }, "full") === "compact";
  const { t } = useTranslation("banque");
  const locale = useLocale();
  const value = useBankBalance();
  return (
    <AmountCard
      icon={Landmark}
      tone="sky"
      label={t("widgets.bankAccounts.title")}
      amount={formatEuros(value, locale)}
      compactAmount={formatEurosCompact(value, locale)}
      compact={compact}
      caption={t("widgets.bankAccounts.caption")}
      href="/banque"
      link={Link}
    />
  );
}
