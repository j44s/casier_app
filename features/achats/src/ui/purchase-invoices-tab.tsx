"use client";

import { Banknote, Eye, FileText } from "lucide-react";
import { useState } from "react";

import { amountInputToCents, formatCents } from "@casier/core/amount";
import { formatDay } from "@casier/core/dates";
import { Button } from "@casier/ui/components/button";
import {
  Empty,
  EmptyState,
  FilterBar,
  SearchField,
  type Sort,
  SortableHead,
  sortRows,
  TablePagination,
  usePagination,
} from "@casier/ui/components/data-table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@casier/ui/components/dialog";
import { PeriodFilter } from "@casier/ui/components/filters";
import { Popover, PopoverContent, PopoverTrigger } from "@casier/ui/components/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { IconAction } from "@casier/ui/custom/icon-action";
import { StateFilter } from "@casier/ui/custom/state-filter";
import { StatusBadge, type StatusTone } from "@casier/ui/custom/status-badge";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { usePurchaseInvoices } from "../application/use-purchase-invoices";
import {
  countByStatus,
  filterPurchaseInvoices,
  NO_FILTERS,
  type PurchaseInvoice,
  type PurchaseInvoiceFilters,
  type PurchaseInvoiceStatus,
  STATE_FILTERS,
  totalCents,
} from "../domain/purchase-invoice";
// Types des textes de ce paquet, pour les écrans qui l'affichent.
import type {} from "../i18n/messages";

const TONES: Record<PurchaseInvoiceStatus, StatusTone> = {
  "a-approuver": "info",
  "a-payer": "warning",
  payee: "success",
  refusee: "danger",
};

type Key = "supplierName" | "invoiceDate" | "amountCents";

/**
 * Onglet « Mes factures » : factures fournisseurs par état, avec recherche, période et montant (ADR 0001 : pas de
 * rédaction ici, une facture d'achat vient d'un dépôt de fichier, hors périmètre de cet écran pour l'instant).
 */
export function PurchaseInvoicesTab() {
  const { t } = useTranslation(["achats", "common"]);
  const locale = useLocale();
  const invoices = usePurchaseInvoices();
  const [filters, setFilters] = useState<PurchaseInvoiceFilters>(NO_FILTERS);
  const [sort, setSort] = useState<Sort<Key>>({ key: "invoiceDate", dir: "desc" });
  const [viewing, setViewing] = useState<PurchaseInvoice | null>(null);

  const filtered = filterPurchaseInvoices(invoices, filters, amountInputToCents);
  const visible = sortRows(filtered, sort, (i, k) => String(i[k]));
  const counts = countByStatus(invoices);
  const pagination = usePagination(visible);
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const change = (patch: Partial<PurchaseInvoiceFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    pagination.resetPage();
  };

  const amountLabel =
    filters.min || filters.max
      ? [filters.min && `≥ ${filters.min}`, filters.max && `≤ ${filters.max}`].filter(Boolean).join(" · ")
      : t("filters.amount");

  const head = (label: string, column: Key, className?: string) => (
    <SortableHead
      label={label}
      column={column}
      sort={sort}
      onSort={(s) => {
        setSort(s);
        pagination.resetPage();
      }}
      className={className}
    />
  );

  return (
    <div className="grid content-start gap-4">
      <p className="text-muted-foreground text-sm tabular-nums">
        {t("invoices.count", { count: visible.length })} · {formatCents(totalCents(visible), locale)}
      </p>

      <StateFilter
        label={t("filters.state")}
        options={STATE_FILTERS.map((value) => ({
          value,
          label: value === "all" ? t("filters.all") : t(`invoices.statuses.${value}`),
          count: value === "all" ? undefined : counts[value],
        }))}
        value={filters.state}
        onChange={(state) => change({ state })}
      />

      <FilterBar>
        <SearchField value={filters.query} onChange={(query) => change({ query })} placeholder={t("invoices.search")} />
        <PeriodFilter value={{ from: filters.from, to: filters.to }} onChange={(p) => change(p)} />
        <Popover>
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className={cn("h-9 gap-1.5", {
                  "border-primary/40 bg-primary/5": filters.min || filters.max,
                  "border-dashed": !(filters.min || filters.max),
                })}
              />
            }
          >
            <Banknote className="text-muted-foreground" /> {amountLabel}
          </PopoverTrigger>
          <PopoverContent align="start" className="grid w-64 grid-cols-2 gap-2">
            <label className="grid gap-1 text-xs font-medium">
              {t("filters.min")}
              <AmountInput value={filters.min} onValueChange={(min) => change({ min })} />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              {t("filters.max")}
              <AmountInput value={filters.max} onValueChange={(max) => change({ max })} />
            </label>
          </PopoverContent>
        </Popover>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={() => change(NO_FILTERS)}>
            {t("common:actions.reset")}
          </Button>
        )}
      </FilterBar>

      {visible.length ? (
        <div className="bg-card overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                {head(t("columns.supplier"), "supplierName", "pl-4")}
                <TableHead>{t("invoices.file")}</TableHead>
                {head(t("invoices.invoiceDate"), "invoiceDate", "w-36")}
                {head(t("invoices.amount"), "amountCents", "w-32")}
                <TableHead className="w-40">{t("invoices.status")}</TableHead>
                <TableHead className="w-14 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="pl-4 font-medium">{i.supplierName || <Empty />}</TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1.5 truncate">
                      <FileText className="text-muted-foreground size-4 shrink-0" />
                      <span className="truncate">{i.fileName}</span>
                      {i.isCredit && (
                        <span className="text-muted-foreground shrink-0 text-xs font-medium tracking-wide uppercase">
                          {t("invoices.credit")}
                        </span>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="tabular-nums">{formatDay(i.invoiceDate, locale)}</TableCell>
                  <TableCell className="tabular-nums">
                    {i.isCredit && "− "}
                    {formatCents(i.amountCents, locale)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge dot tone={TONES[i.status]}>
                      {t(`invoices.statuses.${i.status}`)}
                    </StatusBadge>
                  </TableCell>
                  <TableCell className="pr-4">
                    <IconAction label={t("invoices.view")} onClick={() => setViewing(i)}>
                      <Eye />
                    </IconAction>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination pagination={pagination} itemLabel={t("invoices.items")} />
        </div>
      ) : (
        <EmptyState
          title={hasFilters ? t("invoices.emptyFiltered") : t("invoices.empty")}
          onReset={hasFilters ? () => change(NO_FILTERS) : undefined}
        />
      )}

      <Dialog open={viewing !== null} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>{viewing.fileName}</DialogTitle>
                <DialogDescription>{viewing.supplierName || t("invoices.unknownSupplier")}</DialogDescription>
              </DialogHeader>
              <dl className="bg-muted/40 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border p-4 text-sm">
                <dt className="text-muted-foreground">{t("invoices.invoiceDate")}</dt>
                <dd className="text-right">{formatDay(viewing.invoiceDate, locale)}</dd>
                <dt className="text-muted-foreground">{t("invoices.amount")}</dt>
                <dd className="text-right tabular-nums">
                  {viewing.isCredit && "− "}
                  {formatCents(viewing.amountCents, locale)}
                </dd>
                <dt className="text-muted-foreground">{t("invoices.status")}</dt>
                <dd className="text-right">
                  <StatusBadge dot tone={TONES[viewing.status]}>
                    {t(`invoices.statuses.${viewing.status}`)}
                  </StatusBadge>
                </dd>
              </dl>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
