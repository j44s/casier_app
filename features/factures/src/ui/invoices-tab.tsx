"use client";

import { Banknote, CircleCheck, MoreHorizontal, Pencil, Plus, Send, Trash2, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useTiers } from "@casier/tiers/application/use-tiers";
import { amountInputToCents, formatCents } from "@casier/core/amount";
import { formatDay } from "@casier/core/dates";
import type { Rights } from "@casier/core/services";
import { Button } from "@casier/ui/components/button";
import { Checkbox } from "@casier/ui/components/checkbox";
import {
  EmptyState,
  FilterBar,
  SearchField,
  type Sort,
  SortableHead,
  sortRows,
  TablePagination,
  usePagination,
} from "@casier/ui/components/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { PeriodFilter } from "@casier/ui/components/filters";
import { Popover, PopoverContent, PopoverTrigger } from "@casier/ui/components/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { StateFilter } from "@casier/ui/custom/state-filter";
import { StatusBadge, type StatusTone } from "@casier/ui/custom/status-badge";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useInvoices } from "../application/use-invoices";
import {
  countByStatus,
  filterInvoices,
  type Invoice,
  type InvoiceFilters,
  type InvoiceStatus,
  NO_FILTERS,
  signedCents,
  STATE_FILTERS,
  type StateFilter as InvoiceStateFilter,
  totalCents,
} from "../domain/invoice";
// Types des textes de ce paquet, pour les écrans qui l’affichent (ex. Ventes).
import type {} from "../i18n/messages";
import { OriginInvoiceDialog } from "./origin-invoice-picker";

const TONES: Record<InvoiceStatus, StatusTone> = {
  draft: "neutral",
  pending: "warning",
  paid: "success",
  refused: "danger",
};

type Key = "issuedOn" | "grossCents";

/**
 * Onglet « Factures » (module réutilisable) : factures de vente et avoirs par état, brouillons à part ; recherche,
 * période, montant ; sélection pour encaisser plusieurs factures. Les droits (`rights`) et les adresses des
 * générateurs (`newInvoiceHref`, `newCreditHref` ; `?id=` reprend un brouillon, `?facture=` crée un avoir depuis une
 * facture) viennent de l'écran qui l'affiche, comme le filtre d'état de départ (`initialState`, ex. « À encaisser »
 * depuis l'accueil).
 */
export function InvoicesTab({
  rights,
  newInvoiceHref,
  newCreditHref,
  initialState = "all",
}: {
  rights: Rights;
  newInvoiceHref: string;
  newCreditHref: string;
  initialState?: InvoiceStateFilter;
}) {
  const router = useRouter();
  const [pickingOrigin, setPickingOrigin] = useState(false);
  const { t } = useTranslation(["factures", "common"]);
  const locale = useLocale();
  const { invoices, markSent, markPaid, markRefused, remove, restore } = useInvoices();
  const { byId } = useTiers("client");
  const [filters, setFilters] = useState<InvoiceFilters>({ ...NO_FILTERS, state: initialState });
  const [sort, setSort] = useState<Sort<Key>>({ key: "issuedOn", dir: "desc" });
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  const clientName = (id: string) => (id ? (byId.get(id)?.name ?? t("tab.unknownClient")) : t("tab.noClient"));
  const numberOf = (id: string | undefined) => (id ? invoices.find((x) => x.id === id)?.number : undefined);
  const visible = sortRows(filterInvoices(invoices, filters, clientName, amountInputToCents), sort, (i, k) =>
    String(i[k]),
  );
  const counts = countByStatus(invoices);
  const pagination = usePagination(visible);
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const change = (patch: Partial<InvoiceFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setSelected(new Set());
    pagination.resetPage();
  };

  // Seules les factures à encaisser se sélectionnent (action groupée : encaisser).
  const payable = pagination.rows.filter((i) => i.status === "pending");
  const chosen = invoices.filter((i) => selected.has(i.id));
  const allChosen = payable.length > 0 && payable.every((i) => selected.has(i.id));
  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const pay = (ids: string[]) => {
    markPaid(ids);
    setSelected(new Set());
    toast.success(t("tab.paid", { count: ids.length }));
  };
  const destroy = (invoice: Invoice) => {
    remove(invoice.id);
    toast.success(t("tab.deleted"), {
      description: clientName(invoice.clientId),
      action: { label: t("common:actions.cancel"), onClick: () => restore(invoice) },
    });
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm tabular-nums">
          {t("tab.count", { count: visible.length })} · {formatCents(totalCents(visible), locale)}
        </p>
        {rights.create && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setPickingOrigin(true)}>
              <Undo2 /> {t("tab.createCredit")}
            </Button>
            <Button render={<Link href={newInvoiceHref} />} nativeButton={false}>
              <Plus /> {t("tab.create")}
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <StateFilter
          label={t("filters.state")}
          options={STATE_FILTERS.map((value) => ({
            value,
            label: t(`filters.states.${value}`),
            count: value === "pending" ? counts.pending : undefined,
          }))}
          value={filters.drafts ? null : filters.state}
          onChange={(state) => change({ state, drafts: false })}
        />
        <StateFilter
          label={t("filters.drafts")}
          options={[{ value: "drafts", label: t("states.draft"), count: counts.draft }]}
          value={filters.drafts ? "drafts" : null}
          onChange={() => change({ drafts: !filters.drafts })}
        />
      </div>

      <FilterBar>
        <SearchField value={filters.query} onChange={(query) => change({ query })} placeholder={t("tab.search")} />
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

      {chosen.length > 0 && (
        <div className="bg-primary/5 border-primary/30 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-2 text-sm">
          <span className="font-medium">
            {t("tab.selected", { count: chosen.length })} · {formatCents(totalCents(chosen), locale)}
          </span>
          {rights.update && (
            <Button size="sm" onClick={() => pay(chosen.map((i) => i.id))}>
              <CircleCheck /> {t("actions.markPaid")}
            </Button>
          )}
          <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSelected(new Set())}>
            {t("tab.clearSelection")}
          </Button>
        </div>
      )}

      {visible.length ? (
        <div className="bg-card overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-10 pl-4">
                  <Checkbox
                    checked={allChosen}
                    indeterminate={!allChosen && payable.some((i) => selected.has(i.id))}
                    disabled={!payable.length}
                    onCheckedChange={(on) =>
                      setSelected((s) => {
                        const next = new Set(s);
                        for (const i of payable) {
                          if (on) next.add(i.id);
                          else next.delete(i.id);
                        }
                        return next;
                      })
                    }
                    aria-label={t("tab.selectAll")}
                  />
                </TableHead>
                <TableHead>{t("columns.client")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("columns.invoice")}</TableHead>
                {head(t("columns.issuedOn"), "issuedOn")}
                {head(t("columns.gross"), "grossCents", "text-right [&_button]:ml-auto")}
                <TableHead>{t("columns.state")}</TableHead>
                <TableHead className="w-12 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map((i) => {
                const pending = i.status === "pending";
                const sendable = rights.update && i.status !== "draft" && !i.sentAt;
                const deletable = rights.delete && i.status === "draft";
                const editable = rights.create && i.status === "draft";
                const creditable = rights.create && i.kind === "invoice" && i.status !== "draft";
                const editHref = `${i.kind === "credit" ? newCreditHref : newInvoiceHref}?id=${i.id}`;
                const origin = i.kind === "credit" ? numberOf(i.originInvoiceId) : undefined;
                return (
                  <TableRow key={i.id} data-state={selected.has(i.id) ? "selected" : undefined}>
                    <TableCell className="pl-4">
                      <Checkbox
                        checked={selected.has(i.id)}
                        disabled={!pending}
                        onCheckedChange={() => toggle(i.id)}
                        aria-label={t("tab.select", { name: i.number || clientName(i.clientId) })}
                      />
                    </TableCell>
                    <TableCell>
                      <span className="grid">
                        <span className="font-medium">{clientName(i.clientId)}</span>
                        <span className="text-muted-foreground text-xs tabular-nums md:hidden">
                          {i.number || t("tab.noNumber")}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span className="inline-flex items-center gap-2 tabular-nums">
                        {i.number || <span className="text-muted-foreground">{t("tab.noNumber")}</span>}
                        {i.kind === "credit" && <StatusBadge tone="info">{t("kinds.credit")}</StatusBadge>}
                        {origin && (
                          <span className="text-muted-foreground text-xs">{t("tab.creditOf", { number: origin })}</span>
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="tabular-nums">{formatDay(i.issuedOn, locale)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatCents(signedCents(i), locale)}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-2">
                        <StatusBadge tone={TONES[i.status]}>{t(`states.${i.status}`)}</StatusBadge>
                        {i.sentAt && (
                          <span
                            className="inline-flex"
                            title={t("tab.sentOn", { date: formatDay(i.sentAt.slice(0, 10), locale) })}
                          >
                            <Send className="text-muted-foreground size-3.5" aria-hidden />
                            <span className="sr-only">
                              {t("tab.sentOn", { date: formatDay(i.sentAt.slice(0, 10), locale) })}
                            </span>
                          </span>
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {(rights.update && pending) || sendable || deletable || editable || creditable ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={t("tab.actionsFor", { name: i.number || clientName(i.clientId) })}
                              />
                            }
                          >
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            {editable && (
                              <DropdownMenuItem render={<Link href={editHref} />}>
                                <Pencil /> {t("tab.editDraft")}
                              </DropdownMenuItem>
                            )}
                            {sendable && (
                              <DropdownMenuItem onClick={() => markSent(i.id)}>
                                <Send /> {t("actions.markSent")}
                              </DropdownMenuItem>
                            )}
                            {rights.update && pending && (
                              <>
                                <DropdownMenuItem onClick={() => pay([i.id])}>
                                  <CircleCheck /> {t("actions.markPaid")}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => markRefused(i.id)}>
                                  <X /> {t("actions.markRefused")}
                                </DropdownMenuItem>
                              </>
                            )}
                            {creditable && (
                              <DropdownMenuItem render={<Link href={`${newCreditHref}?facture=${i.id}`} />}>
                                <Undo2 /> {t("tab.creditFrom")}
                              </DropdownMenuItem>
                            )}
                            {deletable && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" onClick={() => destroy(i)}>
                                  <Trash2 /> {t("common:actions.delete")}
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <span className="inline-block size-8 align-middle" aria-hidden />
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <TablePagination pagination={pagination} itemLabel={t("tab.items")} />
        </div>
      ) : (
        <EmptyState
          title={hasFilters ? t("tab.emptyFiltered") : t("tab.empty")}
          onReset={hasFilters ? () => change(NO_FILTERS) : undefined}
        />
      )}
      <OriginInvoiceDialog
        open={pickingOrigin}
        onClose={() => setPickingOrigin(false)}
        onPick={(invoice) => {
          setPickingOrigin(false);
          router.push(`${newCreditHref}?facture=${invoice.id}`);
        }}
      />
    </div>
  );
}
