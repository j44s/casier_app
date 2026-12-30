"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import type * as React from "react";
import { useState } from "react";

import { Button } from "./button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { TableHead } from "./table";
import { cn } from "../lib/utils";
import { useTranslation } from "../hooks/use-i18n";

/* ---------- recherche ---------- */

/**
 * Champ de recherche avec loupe. Pleine largeur sur mobile, 20 rem à partir de `sm` (`className` pour changer :
 * `sm:w-full` dans un panneau). `label` : nom accessible s'il diffère du `placeholder` ; `size="sm"` : hauteur 8.
 * Les autres props (`autoFocus`, `onKeyDown`, `id`…) vont au `<input>`.
 */
export function SearchField({
  value,
  onChange,
  placeholder,
  label,
  size = "default",
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "size" | "type" | "className"> & {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label?: string;
  size?: "sm" | "default";
  className?: string;
}) {
  return (
    <label
      className={cn(
        "bg-muted/60 focus-within:ring-ring/50 flex w-full items-center gap-2 rounded-md border focus-within:ring-[3px] sm:w-80",
        { "h-8 px-2.5": size === "sm", "h-9 px-3": size !== "sm" },
        className,
      )}
    >
      <Search className="text-muted-foreground size-4 shrink-0" aria-hidden />
      <input
        {...props}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
      />
    </label>
  );
}

/* ---------- tri ---------- */

export type Sort<K extends string> = { key: K; dir: "asc" | "desc" } | null;

/** Clic : croissant → décroissant → sans tri. */
function nextSort<K extends string>(sort: Sort<K>, key: K): Sort<K> {
  if (sort?.key !== key) return { key, dir: "asc" };
  return sort.dir === "asc" ? { key, dir: "desc" } : null;
}

const collator = new Intl.Collator("fr", { numeric: true, sensitivity: "base" });

/** Tri stable ; les valeurs vides vont toujours en fin de liste. */
export function sortRows<T, K extends string>(rows: T[], sort: Sort<K>, value: (row: T, key: K) => string): T[] {
  if (!sort) return rows;
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = value(a, sort.key);
    const vb = value(b, sort.key);
    if (!va || !vb) return va ? -1 : vb ? 1 : 0;
    return sign * collator.compare(va, vb);
  });
}

export function SortableHead<K extends string>({
  label,
  column,
  sort,
  onSort,
  className,
}: {
  label: string;
  column: K;
  sort: Sort<K>;
  onSort: (s: Sort<K>) => void;
  className?: string;
}) {
  const active = sort?.key === column ? sort.dir : null;
  const Icon = active === "asc" ? ArrowUp : active === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <TableHead
      className={className}
      aria-sort={active === "asc" ? "ascending" : active === "desc" ? "descending" : undefined}
    >
      <button
        type="button"
        onClick={() => onSort(nextSort(sort, column))}
        className={cn(
          "hover:text-foreground -ml-2 inline-flex h-8 items-center gap-1.5 rounded-md px-2 transition-colors",
          "focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]",
          { "text-foreground": active, "text-muted-foreground": !active },
        )}
      >
        {label}
        <Icon className={cn("size-3.5", !active && "opacity-50")} aria-hidden />
      </button>
    </TableHead>
  );
}

/* ---------- pagination ---------- */

const PAGE_SIZES = [10, 20, 50];

export function usePagination<T>(rows: T[], initialSize = 20) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialSize);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  return {
    rows: rows.slice(current * pageSize, (current + 1) * pageSize),
    total: rows.length,
    page: current,
    pageCount,
    pageSize,
    setPage,
    setPageSize: (s: number) => {
      setPageSize(s);
      setPage(0);
    },
    /** À appeler quand les filtres changent. */
    resetPage: () => setPage(0),
  };
}

export function TablePagination({
  pagination: p,
  itemLabel,
}: {
  pagination: ReturnType<typeof usePagination<unknown>>;
  itemLabel: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
      <div className="text-muted-foreground flex items-center gap-2">
        <span>{t("table.show")}</span>
        <Select
          items={PAGE_SIZES.map((s) => ({ value: String(s), label: String(s) }))}
          value={String(p.pageSize)}
          onValueChange={(v) => v && p.setPageSize(Number(v))}
        >
          <SelectTrigger size="sm" className="w-20" aria-label={t("table.itemsPerPage", { item: itemLabel })}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZES.map((s) => (
              <SelectItem key={s} value={String(s)}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span>{t("table.perPage")}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground tabular-nums">
          {t("table.range", { from: p.page * p.pageSize + 1, to: p.page * p.pageSize + p.rows.length, total: p.total })}
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t("table.previousPage")}
          disabled={p.page === 0}
          onClick={() => p.setPage(p.page - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t("table.nextPage")}
          disabled={p.page >= p.pageCount - 1}
          onClick={() => p.setPage(p.page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/* ---------- cadre ---------- */

/** Barre de filtres collée sous la barre d'onglets (voir StickyTabBar). */
/** Barre de filtres d'un tableau ; collée sous les onglets au défilement, sauf avec `sticky={false}`. */
export function FilterBar({
  children,
  count,
  sticky = true,
}: {
  children: React.ReactNode;
  count?: React.ReactNode;
  sticky?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        sticky && "bg-background/90 sticky top-26 z-[5] border-b py-3 backdrop-blur",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      {count && <p className="text-muted-foreground text-sm tabular-nums">{count}</p>}
    </div>
  );
}

/** Liste vide : cadre pointillé, titre, explication facultative, « Réinitialiser les filtres » si `onReset`. */
export function EmptyState({
  title,
  description,
  onReset,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  onReset?: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className={cn("text-muted-foreground rounded-xl border border-dashed px-6 py-14 text-center", className)}>
      <p className="text-foreground font-semibold">{title}</p>
      {description && <p className="mt-1 text-sm">{description}</p>}
      {onReset && (
        <Button variant="link" onClick={onReset}>
          {t("table.resetFilters")}
        </Button>
      )}
    </div>
  );
}

/** Cellule vide lisible : tiret discret, annoncé « non renseigné ». */
export function Empty() {
  const { t } = useTranslation();
  return (
    <span className="text-muted-foreground/60" aria-label={t("states.notProvided")}>
      —
    </span>
  );
}
