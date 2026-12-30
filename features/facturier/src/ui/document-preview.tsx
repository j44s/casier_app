"use client";

import { Printer, X } from "lucide-react";
import type * as React from "react";
import { useRef } from "react";

import { vatPercent } from "@casier/articles/domain/article";
import type {} from "@casier/articles/i18n/messages";
import { amountInputToCents, formatCents } from "@casier/core/amount";
import { formatDay } from "@casier/core/dates";
import { formatNumber } from "@casier/core/i18n";
import { Button } from "@casier/ui/components/button";
import { FullscreenDialog } from "@casier/ui/components/fullscreen-dialog";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { documentTotals, lineNet, parseDecimal, type SalesDocument } from "../domain/sales-document";
import type {} from "../i18n/messages";

/** Ligne « libellé : valeur » de l'en-tête de l'aperçu (date de validité, échéance…). */
export type PreviewProperty = { label: string; value: string };

/**
 * Aperçu du document au format A4, dans une fenêtre plein écran. Toujours sur fond blanc (comme le papier), quel que
 * soit le thème. « Imprimer » ouvre la feuille seule dans une fenêtre d'impression (PDF possible).
 */
export function DocumentPreview({
  open,
  onClose,
  doc,
  title,
  number,
  properties = [],
  conditions,
  footer,
  actions,
  paidCents = 0,
  amountDueLabel,
}: {
  open: boolean;
  onClose: () => void;
  doc: SalesDocument<unknown>;
  /** « DEVIS », « FACTURE », « AVOIR ». */
  title: string;
  /** `null` : brouillon (pas encore de numéro). */
  number: string | null;
  properties?: PreviewProperty[];
  /** Conditions propres au type de document (moyens de paiement, validité…). */
  conditions?: React.ReactNode;
  /** Bas de page propre au type (bon pour accord, pénalités…). */
  footer?: React.ReactNode;
  /** Actions en plus d'« Imprimer » (ex. : « Générer »). */
  actions?: React.ReactNode;
  /** Déjà payé (acompte) : déduit du net à payer. */
  paidCents?: number;
  amountDueLabel?: string;
}) {
  const { t } = useTranslation(["facturier", "articles", "common"]);
  const locale = useLocale();
  const paper = useRef<HTMLDivElement>(null);
  const totals = documentTotals(doc);
  const { emitter, customer } = doc;
  const percent = (n: number) => formatNumber(locale, n, { maximumFractionDigits: 3 });

  const print = () => {
    const el = paper.current;
    const w = el && window.open("", "_blank", "width=900,height=1100");
    if (!el || !w) return;
    const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((n) => n.outerHTML).join("");
    w.document.write(
      `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><title>${title} ${number ?? ""}</title>${styles}` +
        `<style>@page{size:A4;margin:0}body{margin:0;background:#fff}</style></head><body>${el.outerHTML}</body></html>`,
    );
    w.document.close();
    w.addEventListener("load", () => {
      w.focus();
      w.print();
    });
  };

  return (
    <FullscreenDialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={t("preview.title")}
      className="pt-4"
      containerClassName="max-w-[52rem]"
    >
      <div className="sticky top-0 z-10 mb-4 flex flex-wrap items-center gap-2 rounded-xl border bg-background/95 p-2 shadow-sm backdrop-blur">
        <p className="px-2 text-sm font-medium">{t("preview.title")}</p>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={print}>
            <Printer /> {t("preview.print")}
          </Button>
          {actions}
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={t("preview.close")}>
            <X />
          </Button>
        </div>
      </div>

      <div
        ref={paper}
        className="mx-auto flex aspect-[210/297] w-full max-w-[52rem] flex-col gap-6 bg-white p-[6%] text-[11px] leading-snug text-neutral-800 shadow-xl ring-1 ring-black/5 sm:text-xs"
      >
        <header className="grid grid-cols-2 gap-6">
          <div className="grid content-start gap-0.5">
            {emitter.logo && (
              // eslint-disable-next-line @next/next/no-img-element -- data URL enregistrée dans le document
              <img src={emitter.logo} alt="" className="mb-2 max-h-16 max-w-40 object-contain object-left" />
            )}
            <p className="text-sm font-semibold text-neutral-950">{emitter.tradeName || emitter.legalName}</p>
            {emitter.tradeName && emitter.legalName && emitter.tradeName !== emitter.legalName && (
              <p>{emitter.legalName}</p>
            )}
            <p>{emitter.address}</p>
            {emitter.address2 && <p>{emitter.address2}</p>}
            <p>{[emitter.postalCode, emitter.city].filter(Boolean).join(" ")}</p>
            {emitter.email && <p>{emitter.email}</p>}
            {emitter.phone && <p>{emitter.phone}</p>}
          </div>
          <div className="grid content-start justify-items-end gap-1 text-right">
            <p className="text-2xl font-semibold tracking-wide text-neutral-950">{title}</p>
            <p className="font-medium">{number ?? t("preview.draft")}</p>
            <p>
              {t("preview.issuedOn")} : {formatDay(doc.issuedOn, locale)}
            </p>
            {properties.map((p) => (
              <p key={p.label}>
                {p.label} : {p.value}
              </p>
            ))}
          </div>
        </header>

        <div className="grid grid-cols-2 gap-6">
          <div />
          <div className="grid gap-0.5 rounded-md border border-neutral-200 p-3">
            <p className="text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">
              {t("preview.customer")}
            </p>
            {customer ? (
              <>
                <p className="text-sm font-semibold text-neutral-950">{customer.name}</p>
                {customer.contact && <p>{customer.contact}</p>}
                <p>{customer.address}</p>
                <p>{[customer.postalCode, customer.city].filter(Boolean).join(" ")}</p>
                {customer.siret && <p>{t("preview.siret", { value: customer.siret })}</p>}
                {customer.vatNumber && <p>{t("preview.vat", { value: customer.vatNumber })}</p>}
              </>
            ) : (
              <p className="text-neutral-400">{t("preview.noCustomer")}</p>
            )}
          </div>
        </div>

        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-neutral-300 text-left text-[10px] tracking-wide text-neutral-500 uppercase">
              <th className="py-1.5 pr-2 font-medium">{t("preview.columns.label")}</th>
              <th className="px-2 py-1.5 text-right font-medium">{t("preview.columns.quantity")}</th>
              <th className="px-2 py-1.5 font-medium">{t("preview.columns.unit")}</th>
              <th className="px-2 py-1.5 text-right font-medium">{t("preview.columns.unitPrice")}</th>
              <th className="px-2 py-1.5 text-right font-medium">{t("preview.columns.discount")}</th>
              <th className="px-2 py-1.5 text-right font-medium">{t("preview.columns.vat")}</th>
              <th className="py-1.5 pl-2 text-right font-medium">{t("preview.columns.net")}</th>
            </tr>
          </thead>
          <tbody>
            {doc.lines.map((line) => {
              const qty = parseDecimal(line.quantity);
              const discount = parseDecimal(line.discount);
              const price = amountInputToCents(line.unitPrice);
              return (
                <tr key={line.id} className="border-b border-neutral-100 align-top">
                  <td className="py-1.5 pr-2">
                    <p className="font-medium text-neutral-950">{line.label}</p>
                    {line.code && <p className="text-neutral-500">{line.code}</p>}
                    {line.detail && <p className="whitespace-pre-line text-neutral-500">{line.detail}</p>}
                  </td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{qty === null ? "" : percent(qty)}</td>
                  <td className="px-2 py-1.5">{t(`articles:units.${line.unit}`)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {price === null ? "" : formatCents(price, locale)}
                  </td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{discount ? percent(discount) : ""}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {emitter.vatFranchise ? "—" : percent(vatPercent(line.vatRate))}
                  </td>
                  <td className="py-1.5 pl-2 text-right tabular-nums">{formatCents(lineNet(line), locale)}</td>
                </tr>
              );
            })}
            {doc.lines.length === 0 && (
              <tr>
                <td colSpan={7} className="py-4 text-center text-neutral-400">
                  {t("preview.noLines")}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="grid grid-cols-2 items-start gap-6">
          {emitter.vatFranchise ? (
            <p className="text-neutral-600">{t("preview.vatFranchise")}</p>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-neutral-300 text-left text-[10px] tracking-wide text-neutral-500 uppercase">
                  <th className="py-1 font-medium">{t("preview.vatTable.rate")}</th>
                  <th className="py-1 text-right font-medium">{t("preview.vatTable.base")}</th>
                  <th className="py-1 text-right font-medium">{t("preview.vatTable.amount")}</th>
                </tr>
              </thead>
              <tbody>
                {totals.bases.map((b) => (
                  <tr key={b.rate} className="border-b border-neutral-100">
                    <td className="py-1">{percent(b.percent)} %</td>
                    <td className="py-1 text-right tabular-nums">{formatCents(b.base, locale)}</td>
                    <td className="py-1 text-right tabular-nums">{formatCents(b.vat, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            {totals.globalDiscount > 0 && (
              <>
                <dt>{t("totals.lines")}</dt>
                <dd className="text-right tabular-nums">{formatCents(totals.lines, locale)}</dd>
                <dt>{t("totals.globalDiscount")}</dt>
                <dd className="text-right tabular-nums">− {formatCents(totals.globalDiscount, locale)}</dd>
              </>
            )}
            <dt>{t("totals.net")}</dt>
            <dd className="text-right tabular-nums">{formatCents(totals.net, locale)}</dd>
            <dt>{t("totals.vat")}</dt>
            <dd className="text-right tabular-nums">{formatCents(totals.vat, locale)}</dd>
            <dt className="font-semibold text-neutral-950">{t("totals.gross")}</dt>
            <dd className="text-right font-semibold text-neutral-950 tabular-nums">
              {formatCents(totals.gross, locale)}
            </dd>
            {paidCents > 0 && (
              <>
                <dt>{t("totals.paid")}</dt>
                <dd className="text-right tabular-nums">− {formatCents(paidCents, locale)}</dd>
              </>
            )}
            <div className="col-span-2 mt-1 flex justify-between gap-4 rounded bg-neutral-900 px-2 py-1.5 font-semibold text-white">
              <dt className="uppercase">{amountDueLabel ?? t("totals.toPay")}</dt>
              <dd className="tabular-nums">{formatCents(totals.gross - paidCents, locale)}</dd>
            </div>
          </dl>
        </div>

        {conditions && <div className="grid gap-1">{conditions}</div>}
        {footer}

        <footer className="mt-auto border-t border-neutral-200 pt-2 text-center text-[10px] text-neutral-500">
          {[
            emitter.legalName,
            emitter.legalForm,
            emitter.siret && t("preview.siret", { value: emitter.siret }),
            emitter.naf && t("preview.naf", { value: emitter.naf }),
            emitter.vatNumber && t("preview.vat", { value: emitter.vatNumber }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </footer>
      </div>
    </FullscreenDialog>
  );
}
