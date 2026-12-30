"use client";

import type * as React from "react";

import { formatCents } from "@casier/core/amount";
import { Input } from "@casier/ui/components/input";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { globalDiscountError, type Totals } from "../domain/sales-document";
import type {} from "../i18n/messages";

/**
 * Barre collée en bas de l'écran, même quand le document est court (`mt-auto` dans la colonne de la page) : totaux
 * du document, remise globale et actions (aperçu, brouillon, générer). Les montants changent à chaque frappe, sans
 * saut (chiffres à chasse fixe).
 */
export function TotalsBar({
  totals,
  globalDiscount,
  onGlobalDiscount,
  readOnly,
  paidCents = 0,
  children,
}: {
  totals: Totals;
  /** Déjà payé : ajoute « Restant à payer ». */
  paidCents?: number;
  globalDiscount: string;
  onGlobalDiscount: (value: string) => void;
  readOnly?: boolean;
  /** Boutons d'action, à droite. */
  children: React.ReactNode;
}) {
  const { t } = useTranslation(["facturier"]);
  const locale = useLocale();
  const discountInvalid = globalDiscountError(globalDiscount);

  return (
    <div className="bg-background/85 supports-backdrop-filter:bg-background/70 sticky bottom-0 mt-auto z-10 -mx-4 border-t px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2">
        <dl className="flex flex-wrap items-end gap-x-6 gap-y-2 text-sm">
          <Amount label={t("totals.net")} value={formatCents(totals.net, locale)} className="hidden sm:grid" />
          <Amount label={t("totals.vat")} value={formatCents(totals.vat, locale)} className="hidden sm:grid" />
          <div className="grid gap-0.5">
            <dt>
              <label htmlFor="global-discount" className="text-muted-foreground text-xs">
                {t("totals.globalDiscount")}
              </label>
            </dt>
            <dd className="relative">
              <Input
                id="global-discount"
                value={globalDiscount}
                readOnly={readOnly}
                inputMode="decimal"
                placeholder="0"
                onChange={(e) => onGlobalDiscount(e.target.value)}
                aria-invalid={discountInvalid || undefined}
                title={discountInvalid ? t("totals.discountError") : undefined}
                className="h-7 w-20 pr-6 text-right tabular-nums"
              />
              <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-xs">
                %
              </span>
            </dd>
          </div>
          <Amount label={t("totals.gross")} value={formatCents(totals.gross, locale)} strong={paidCents === 0} />
          {paidCents > 0 && (
            <Amount label={t("totals.remaining")} value={formatCents(totals.gross - paidCents, locale)} strong />
          )}
        </dl>
        <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

function Amount({
  label,
  value,
  strong,
  className,
}: {
  label: string;
  value: string;
  strong?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-0.5", className)}>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className={cn("tabular-nums transition-colors", { "text-lg font-semibold": strong, "font-medium": !strong })}>
        {value}
      </dd>
    </div>
  );
}
