"use client";

import { CircleAlert, CircleCheck, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { formatAmountInput, parseAmount } from "@casier/core/amount";
import { Button } from "@casier/ui/components/button";
import { EmptyState, SortableHead, TablePagination, usePagination } from "@casier/ui/components/data-table";
import { PeriodFilter } from "@casier/ui/components/filters";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@casier/ui/components/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@casier/ui/components/popover";
import { Switch } from "@casier/ui/components/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { ButtonGroup } from "@casier/ui/components/button-group";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { BankAccount } from "../domain/bank";
import {
  activeFilterCount,
  DEFAULT_SORT,
  type Direction,
  merchantOf,
  NO_FILTERS,
  sortTransactions,
  type Transaction,
  type TransactionFilters,
  type TransactionSort,
} from "../domain/transaction";
import { CategoryIcon } from "./category-icon";
import { useMoney } from "./use-money";

const DIRECTIONS: Direction[] = ["all", "debit", "credit"];

/** Barre de filtres : sens, libellé, période, montant, « à justifier ». */
export function TransactionFiltersBar({
  filters,
  onChange,
  count,
}: {
  filters: TransactionFilters;
  onChange: (f: TransactionFilters) => void;
  count: number;
}) {
  const { t } = useTranslation("banque");
  const { money } = useMoney();
  const set = (patch: Partial<TransactionFilters>) => onChange({ ...filters, ...patch });
  const amountActive = filters.min !== undefined || filters.max !== undefined;
  const amountLabel = !amountActive
    ? t("filters.amount")
    : filters.min !== undefined && filters.max !== undefined
      ? `${money(filters.min)} – ${money(filters.max)}`
      : filters.min !== undefined
        ? `≥ ${money(filters.min)}`
        : `≤ ${money(filters.max!)}`;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ButtonGroup aria-label={t("filters.direction")}>
          {DIRECTIONS.map((d) => (
            <Button
              key={d}
              variant={filters.direction === d ? "default" : "outline"}
              size="sm"
              aria-pressed={filters.direction === d}
              onClick={() => set({ direction: d })}
              className="px-3"
            >
              {t(`filters.${d}`)}
            </Button>
          ))}
        </ButtonGroup>
        <InputGroup className="h-8 w-full min-w-48 flex-1 sm:max-w-80">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder={t("filters.search")}
            aria-label={t("filters.search")}
          />
        </InputGroup>
        <PeriodFilter value={{ from: filters.from, to: filters.to }} onChange={(p) => set(p)} />
        <Popover>
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className={cn("h-8 rounded-full", {
                  "border-primary/40 bg-primary/10 text-primary": amountActive,
                  "border-dashed": !amountActive,
                })}
              />
            }
          >
            € {amountLabel}
          </PopoverTrigger>
          <PopoverContent align="start" className="grid w-64 grid-cols-2 gap-2">
            <label className="grid gap-1 text-xs font-medium">
              {t("filters.min")}
              <AmountInput
                value={filters.min === undefined ? "" : formatAmountInput(filters.min)}
                onValueChange={(v) => set({ min: parseAmount(v) })}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              {t("filters.max")}
              <AmountInput
                value={filters.max === undefined ? "" : formatAmountInput(filters.max)}
                onValueChange={(v) => set({ max: parseAmount(v) })}
              />
            </label>
          </PopoverContent>
        </Popover>
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm font-medium">
          <Switch checked={filters.unmatched} onCheckedChange={(unmatched) => set({ unmatched })} />
          {t("filters.unmatched")}
        </label>
      </div>
      <div className="text-muted-foreground flex items-center gap-2 text-xs">
        <span aria-live="polite">{t("filters.results", { count })}</span>
        {activeFilterCount(filters) > 0 && (
          <Button variant="ghost" size="xs" onClick={() => onChange({ ...NO_FILTERS, accountId: filters.accountId })}>
            <X /> {t("filters.clear")}
          </Button>
        )}
      </div>
    </div>
  );
}

/** Nombre de transactions par page par défaut. */
const PAGE_SIZE = 20;

/**
 * Tableau paginé des transactions (20 par page par défaut) : date, marchand lisible (moyen de paiement, montant
 * d'origine), compte, justificatif et montant ; tri par date ou par montant. `resetKey` change avec les filtres :
 * on revient alors à la première page.
 */
export function TransactionList({
  transactions,
  accounts,
  resetKey,
  onOpen,
}: {
  transactions: Transaction[];
  accounts: BankAccount[];
  resetKey: string;
  onOpen: (t: Transaction) => void;
}) {
  const { t } = useTranslation(["banque", "common"]);
  const { money, day, number } = useMoney();
  const [sort, setSort] = useState<TransactionSort>(DEFAULT_SORT);
  const sorted = useMemo(() => sortTransactions(transactions, sort), [transactions, sort]);
  const pagination = usePagination(sorted, PAGE_SIZE);
  // Nouveaux filtres : retour à la première page (pas quand une transaction change, ex. une note).
  const [lastKey, setLastKey] = useState(resetKey);
  if (lastKey !== resetKey) {
    setLastKey(resetKey);
    pagination.resetPage();
  }
  const accountOf = (id: string) => accounts.find((a) => a.id === id);
  const head = (key: TransactionSort["key"], label: string, className?: string) => (
    <SortableHead
      label={label}
      column={key}
      sort={sort}
      // Pas de « sans tri » : un troisième clic revient à l'ordre par défaut (date décroissante).
      onSort={(next) => setSort(next ?? DEFAULT_SORT)}
      className={className}
    />
  );

  if (!transactions.length)
    return <EmptyState title={t("list.empty")} description={t("list.emptyHint")} className="py-16" />;

  return (
    <div className="bg-card overflow-hidden rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            {head("date", t("list.columns.date"), "w-32 pl-4")}
            <TableHead>{t("list.columns.label")}</TableHead>
            <TableHead className="hidden lg:table-cell">{t("list.columns.account")}</TableHead>
            <TableHead className="hidden w-44 md:table-cell">{t("list.columns.receipt")}</TableHead>
            {head("amount", t("list.columns.amount"), "w-36 pr-4 text-right [&>button]:ml-auto")}
          </TableRow>
        </TableHeader>
        <TableBody>
          {pagination.rows.map((tx) => {
            const account = accountOf(tx.accountId);
            return (
              <TableRow key={tx.id} className="cursor-pointer" onClick={() => onOpen(tx)}>
                <TableCell className="text-muted-foreground pl-4 text-sm tabular-nums">{day(tx.date)}</TableCell>
                <TableCell className="max-w-0 min-w-48">
                  <div className="flex items-center gap-3">
                    <CategoryIcon category={tx.category} />
                    <span className="min-w-0">
                      {/* Bouton pour le clavier ; la ligne entière reste cliquable à la souris. */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpen(tx);
                        }}
                        title={tx.label}
                        className="block max-w-full truncate text-left text-sm font-medium outline-none hover:underline focus-visible:underline"
                      >
                        {merchantOf(tx.label)}
                      </button>
                      <span className="text-muted-foreground block truncate text-xs">
                        {t(`means.${tx.means}`)}
                        {tx.original &&
                          ` · ${t("list.original", {
                            amount: number(tx.original.amount),
                            currency: tx.original.currency,
                          })}`}
                      </span>
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground hidden max-w-48 truncate text-sm lg:table-cell">
                  {account?.name}
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <MatchBadge tx={tx} />
                </TableCell>
                <TableCell
                  className={cn(
                    "pr-4 text-right text-sm font-semibold tabular-nums",
                    tx.amount > 0 && "text-emerald-600 dark:text-emerald-400",
                  )}
                >
                  {money(tx.amount, account?.currency ?? "EUR", true)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <TablePagination pagination={pagination} itemLabel={t("list.itemLabel")} />
    </div>
  );
}

/** « Justifiée » (nom du justificatif au survol) ou « À justifier ». */
export function MatchBadge({ tx }: { tx: Transaction }) {
  const { t } = useTranslation("banque");
  return tx.match ? (
    <span
      title={tx.match.name}
      className="inline-flex max-w-40 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
    >
      <CircleCheck className="size-3 shrink-0" />
      <span className="truncate">{tx.match.name.replace(/\.[a-z0-9]+$/i, "")}</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
      <CircleAlert className="size-3" /> {t("list.toJustify")}
    </span>
  );
}
