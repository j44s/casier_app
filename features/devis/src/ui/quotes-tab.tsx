"use client";

import { Check, MoreHorizontal, Pencil, Plus, Receipt, Send, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { useTiers } from "@casier/tiers/application/use-tiers";
import { formatCents } from "@casier/core/amount";
import { formatDay, localDay } from "@casier/core/dates";
import type { Rights } from "@casier/core/services";
import { Button } from "@casier/ui/components/button";
import { EmptyState, FilterBar, SearchField, TablePagination, usePagination } from "@casier/ui/components/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { Switch } from "@casier/ui/components/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { StateFilter } from "@casier/ui/custom/state-filter";
import { StatusBadge, type StatusTone } from "@casier/ui/custom/status-badge";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { useQuotes } from "../application/use-quotes";
import {
  canAnswer,
  countByState,
  filterQuotes,
  NO_FILTERS,
  type Quote,
  type QuoteFilters,
  type QuoteState,
  quoteState,
  STATE_FILTERS,
} from "../domain/quote";
// Types des textes de ce paquet, pour les écrans qui l’affichent (ex. Ventes).
import type {} from "../i18n/messages";

const TONES: Record<QuoteState, StatusTone> = {
  draft: "neutral",
  pending: "info",
  accepted: "success",
  refused: "danger",
  expired: "warning",
};

/**
 * Onglet « Devis » (module réutilisable) : devis par état, brouillons à part, recherche par client ou numéro,
 * « Non envoyés ». Les droits viennent de l'écran qui l'affiche (`rights`), comme l'adresse du générateur
 * (`createHref`, `?id=` pour reprendre un brouillon) : le module ne connaît pas les routes.
 */
export function QuotesTab({
  rights,
  createHref,
  invoiceHref,
}: {
  rights: Rights;
  createHref: string;
  /** Générateur de facture : « Facturer » un devis accepté ouvre `invoiceHref?devis=<id>`. */
  invoiceHref: string;
}) {
  const { t } = useTranslation(["devis", "common"]);
  const locale = useLocale();
  const { quotes, markSent, answer, remove, restore } = useQuotes();
  const { byId } = useTiers("client");
  const [filters, setFilters] = useState<QuoteFilters>(NO_FILTERS);

  const today = localDay(new Date());
  const clientName = (id: string) => (id ? (byId.get(id)?.name ?? t("tab.unknownClient")) : t("tab.noClient"));
  const visible = filterQuotes(quotes, filters, today, clientName);
  const counts = countByState(quotes, today);
  const pagination = usePagination(visible);
  const hasFilters = Boolean(filters.query || filters.unsentOnly || filters.state !== "all" || filters.drafts);
  const change = (patch: Partial<QuoteFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    pagination.resetPage();
  };

  const destroy = (quote: Quote) => {
    remove(quote.id);
    toast.success(t("tab.deleted"), {
      description: clientName(quote.clientId),
      action: { label: t("common:actions.cancel"), onClick: () => restore(quote) },
    });
  };

  return (
    <div className="grid content-start gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm tabular-nums">{t("tab.count", { count: visible.length })}</p>
        {rights.create && (
          <Button render={<Link href={createHref} />} nativeButton={false}>
            <Plus /> {t("tab.create")}
          </Button>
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
        <label className="flex h-9 items-center gap-2 rounded-md border px-3 text-sm">
          <Switch checked={filters.unsentOnly} onCheckedChange={(unsentOnly) => change({ unsentOnly })} />
          {t("filters.unsent")}
        </label>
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
                <TableHead className="pl-4">{t("columns.client")}</TableHead>
                <TableHead>{t("columns.issuedOn")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("columns.validUntil")}</TableHead>
                <TableHead className="text-right">{t("columns.gross")}</TableHead>
                <TableHead>{t("columns.state")}</TableHead>
                <TableHead className="w-12 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map((q) => {
                const state = quoteState(q, today);
                const answerable = rights.update && canAnswer(q);
                const sendable = rights.update && state !== "draft" && !q.sentAt;
                const deletable = rights.delete && state === "draft";
                const editable = rights.create && state === "draft";
                const invoiceable = rights.create && state === "accepted";
                return (
                  <TableRow key={q.id}>
                    <TableCell className="pl-4">
                      <span className="grid">
                        <span className="font-medium">{clientName(q.clientId)}</span>
                        <span className="text-muted-foreground text-xs tabular-nums">
                          {q.number || t("tab.noNumber")}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="tabular-nums">{formatDay(q.issuedOn, locale)}</TableCell>
                    <TableCell className="hidden tabular-nums md:table-cell">
                      {formatDay(q.validUntil, locale)}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatCents(q.grossCents, locale)}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-2">
                        <StatusBadge tone={TONES[state]}>{t(`states.${state}`)}</StatusBadge>
                        {q.sentAt && (
                          <span
                            title={t("tab.sentOn", { date: formatDay(q.sentAt.slice(0, 10), locale) })}
                            className="inline-flex"
                          >
                            <Send className="text-muted-foreground size-3.5" aria-hidden />
                            <span className="sr-only">
                              {t("tab.sentOn", { date: formatDay(q.sentAt.slice(0, 10), locale) })}
                            </span>
                          </span>
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {editable || invoiceable || answerable || sendable || deletable ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={t("tab.actionsFor", { name: q.number || clientName(q.clientId) })}
                              />
                            }
                          >
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            {editable && (
                              <DropdownMenuItem render={<Link href={`${createHref}?id=${q.id}`} />}>
                                <Pencil /> {t("tab.editDraft")}
                              </DropdownMenuItem>
                            )}
                            {invoiceable && (
                              <DropdownMenuItem render={<Link href={`${invoiceHref}?devis=${q.id}`} />}>
                                <Receipt /> {t("actions.invoice")}
                              </DropdownMenuItem>
                            )}
                            {sendable && (
                              <DropdownMenuItem onClick={() => markSent(q.id)}>
                                <Send /> {t("actions.markSent")}
                              </DropdownMenuItem>
                            )}
                            {answerable && (
                              <>
                                <DropdownMenuItem onClick={() => answer(q.id, "accepted")}>
                                  <Check /> {t("actions.accept")}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => answer(q.id, "refused")}>
                                  <X /> {t("actions.refuse")}
                                </DropdownMenuItem>
                              </>
                            )}
                            {deletable && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" onClick={() => destroy(q)}>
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
    </div>
  );
}
