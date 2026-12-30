"use client";

import { BadgeCheck } from "lucide-react";
import Link from "next/link";

import { CountCard } from "@casier/ui/custom/count-card";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useInvoicesToApprove } from "../../application/use-invoices-to-approve";
// Déclare l'espace de noms du paquet à l'application, qui affiche ce widget sur l'accueil.
import type {} from "../../i18n/messages";

/** Écran Ventes, onglet Factures, filtre « À encaisser » (adresse de l'écran Ventes, qui affiche ce module). */
const INVOICES_TO_COLLECT = "/ventes?etat=a-encaisser#factures";

/** Widget de l'accueil « Factures à approuver » : lien vers les factures à encaisser. */
export function InvoicesToApproveWidget() {
  const { t } = useTranslation("factures");
  return (
    <CountCard
      icon={BadgeCheck}
      count={useInvoicesToApprove()}
      label={t("widgets.invoicesToApprove.title")}
      href={INVOICES_TO_COLLECT}
      link={Link}
    />
  );
}
