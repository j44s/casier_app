"use client";

import {
  AlertTriangle,
  Building2,
  Copy,
  ExternalLink,
  Eye,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Repeat2,
  Share2,
  ShieldCheck,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";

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
import { foldText } from "@casier/core/text";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { FacetFilter } from "@casier/ui/components/filters";
import { Button } from "@casier/ui/components/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@casier/ui/components/tooltip";
import { CopyButton } from "@casier/ui/custom/copy-button";
import { cn } from "@casier/ui/lib/utils";
import { formatRelative } from "@casier/core/dates";
import { useCopy } from "@casier/ui/hooks/use-copy";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { domainOf, hrefOf, isWeak, strengthOf } from "../domain/password";
import type { VaultEntry } from "../domain/entry";
import { SiteAvatar, StrengthMeter } from "./vault-parts";

type Key = "site" | "login" | "strength" | "updatedAt";
type Health = "all" | "weak" | "reused" | "firm";

/** Options du filtre « Partage » (textes : `share.<valeur>`). */
const SHARES = ["owners", "personal", "firm"] as const;

const matchesShare = (e: VaultEntry, v: string) =>
  v === "owners" ? e.shareOwners : v === "personal" ? !e.shareOwners : e.shareFirm;

export function VaultTable({
  entries,
  reused,
  onOpen,
  onEdit,
  onDelete,
}: {
  entries: VaultEntry[];
  reused: Set<string>;
  onOpen: (entry: VaultEntry) => void;
  onEdit: (entry: VaultEntry) => void;
  onDelete: (entry: VaultEntry) => void;
}) {
  const { t } = useTranslation(["trousseau", "common"]);
  const locale = useLocale();
  const { copy } = useCopy();
  const [query, setQuery] = useState("");
  const [shares, setShares] = useState<string[]>([]);
  const [health, setHealth] = useState<Health>("all");
  const [sort, setSort] = useState<Sort<Key>>({ key: "site", dir: "asc" });

  const stats = useMemo(
    () => ({
      all: entries.length,
      weak: entries.filter((e) => isWeak(e.password)).length,
      reused: entries.filter((e) => reused.has(e.id)).length,
      firm: entries.filter((e) => e.shareFirm).length,
    }),
    [entries, reused],
  );

  const q = foldText(query.trim());
  const filtered = entries.filter(
    (e) =>
      (!q || foldText(`${e.site} ${e.url} ${e.login} ${e.comment}`).includes(q)) &&
      (!shares.length || shares.some((v) => matchesShare(e, v))) &&
      (health === "all" ||
        (health === "weak" && isWeak(e.password)) ||
        (health === "reused" && reused.has(e.id)) ||
        (health === "firm" && e.shareFirm)),
  );
  const pagination = usePagination(
    sortRows(filtered, sort, (e, k) =>
      k === "strength" ? String(strengthOf(e.password).score) : k === "updatedAt" ? String(e.updatedAt) : e[k],
    ),
    10,
  );
  const hasFilters = Boolean(q || shares.length || health !== "all");
  const reset = () => {
    setQuery("");
    setShares([]);
    setHealth("all");
    pagination.resetPage();
  };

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

  // Textes des cartes : `table.cards.<clé>.label` et `.hint`.
  const cards: { key: Health; value: number; icon: typeof KeyRound; tone: string }[] = [
    { key: "all", value: stats.all, icon: KeyRound, tone: "bg-primary/10 text-primary" },
    { key: "weak", value: stats.weak, icon: AlertTriangle, tone: "bg-destructive/10 text-destructive" },
    { key: "reused", value: stats.reused, icon: Repeat2, tone: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
    { key: "firm", value: stats.firm, icon: Building2, tone: "bg-sky-500/15 text-sky-600 dark:text-sky-400" },
  ];
  const score = stats.all
    ? Math.round(
        ((stats.all - new Set([...entries.filter((e) => isWeak(e.password)).map((e) => e.id), ...reused]).size) /
          stats.all) *
          100,
      )
    : 100;

  return (
    <div className="grid min-w-0 grid-cols-1 content-start gap-5">
      {/* Santé du trousseau : chaque carte filtre le tableau. */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_repeat(4,1fr)]">
        <div className="bg-card flex items-center gap-4 rounded-xl border p-4 sm:col-span-2 xl:col-span-1">
          <ScoreRing value={score} />
          <div className="grid gap-0.5">
            <span className="text-sm font-semibold">{t("table.health")}</span>
            <span className="text-muted-foreground text-xs">
              {score >= 90 ? t("table.healthExcellent") : score >= 70 ? t("table.healthFair") : t("table.healthPoor")}
            </span>
          </div>
        </div>
        {cards.map((c) => {
          const active = health === c.key && c.key !== "all";
          return (
            <button
              key={c.key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setHealth(active || c.key === "all" ? "all" : c.key);
                pagination.resetPage();
              }}
              className={cn(
                "bg-card hover:bg-muted/40 focus-visible:ring-ring/50 grid min-w-0 gap-2 rounded-xl border p-4 text-left transition-all outline-none focus-visible:ring-[3px]",
                active && "border-foreground/25 bg-muted/50 shadow-sm",
              )}
            >
              <span className="flex items-center justify-between">
                <span className="text-muted-foreground text-xs font-medium">{t(`table.cards.${c.key}.label`)}</span>
                <span className={cn("grid size-7 place-items-center rounded-lg", c.tone)}>
                  <c.icon className="size-3.5" />
                </span>
              </span>
              <span className="text-2xl font-semibold tabular-nums">{c.value}</span>
              <span className="text-muted-foreground truncate text-xs">{t(`table.cards.${c.key}.hint`)}</span>
            </button>
          );
        })}
      </div>

      <FilterBar sticky={false} count={t("table.count", { count: filtered.length })}>
        <SearchField
          value={query}
          onChange={(v) => {
            setQuery(v);
            pagination.resetPage();
          }}
          placeholder={t("table.search")}
        />
        <FacetFilter
          icon={Share2}
          label={t("table.share")}
          options={SHARES.map((value) => ({
            value,
            label: t(`share.${value}`),
            count: entries.filter((e) => matchesShare(e, value)).length,
          }))}
          selected={shares}
          onChange={(v) => {
            setShares(v);
            pagination.resetPage();
          }}
        />
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={reset}>
            {t("common:actions.reset")}
          </Button>
        )}
      </FilterBar>

      {filtered.length ? (
        <div className="bg-card overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                {head(t("table.site"), "site", "pl-4")}
                {head(t("fields.login"), "login", "hidden md:table-cell")}
                <TableHead className="hidden w-44 lg:table-cell">{t("fields.password")}</TableHead>
                {head(t("table.strength"), "strength", "w-40")}
                <TableHead className="hidden w-36 xl:table-cell">{t("table.share")}</TableHead>
                {head(t("table.modified"), "updatedAt", "hidden w-40 lg:table-cell")}
                <TableHead className="w-12 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map((e) => (
                <TableRow
                  key={e.id}
                  className="group cursor-pointer"
                  onClick={() => onOpen(e)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" && ev.target === ev.currentTarget) onOpen(e);
                  }}
                  tabIndex={0}
                  aria-label={t("table.open", { site: e.site })}
                >
                  <TableCell className="pl-4">
                    <span className="flex min-w-0 items-center gap-3">
                      <SiteAvatar site={e.site} url={e.url} />
                      <span className="grid min-w-0">
                        <span className="truncate font-medium">{e.site}</span>
                        <span className="text-muted-foreground truncate text-xs">{domainOf(e.url) || "—"}</span>
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden max-w-56 md:table-cell">
                    <span className="flex items-center gap-1">
                      <span className="truncate font-mono text-xs" title={e.login}>
                        {e.login || "—"}
                      </span>
                      <CopyButton
                        value={e.login}
                        label={t("copy.login")}
                        message={t("copy.loginDone")}
                        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      />
                    </span>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <span className="flex items-center gap-1">
                      <span className="text-muted-foreground font-mono tracking-widest">••••••••••</span>
                      <CopyButton
                        value={e.password}
                        label={t("copy.password")}
                        message={t("copy.passwordDone")}
                        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      />
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="flex flex-wrap items-center gap-2">
                      <StrengthMeter password={e.password} />
                      {reused.has(e.id) && (
                        <Tooltip>
                          <TooltipTrigger render={<span className="text-amber-600 dark:text-amber-400" />}>
                            <Repeat2 className="size-4" aria-label={t("table.reused")} />
                          </TooltipTrigger>
                          <TooltipContent>{t("table.reusedHint")}</TooltipContent>
                        </Tooltip>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="hidden xl:table-cell">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <Tooltip>
                        <TooltipTrigger render={<span />}>
                          {e.shareOwners ? <Users className="size-4" /> : <User className="size-4" />}
                        </TooltipTrigger>
                        <TooltipContent>{e.shareOwners ? t("share.owners") : t("share.personal")}</TooltipContent>
                      </Tooltip>
                      {e.shareFirm && (
                        <Tooltip>
                          <TooltipTrigger render={<span className="text-sky-600 dark:text-sky-400" />}>
                            <Building2 className="size-4" />
                          </TooltipTrigger>
                          <TooltipContent>{t("share.firm")}</TooltipContent>
                        </Tooltip>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden text-xs lg:table-cell">
                    {formatRelative(new Date(e.updatedAt).toISOString(), new Date(), locale)}
                  </TableCell>
                  <TableCell className="pr-4" onClick={(ev) => ev.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button variant="ghost" size="icon-sm" aria-label={t("table.actionsFor", { site: e.site })} />
                        }
                      >
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        <DropdownMenuItem onClick={() => onOpen(e)}>
                          <Eye /> {t("table.view")}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEdit(e)}>
                          <Pencil /> {t("common:actions.edit")}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => void copy(e.password, t("copy.passwordDone"))}>
                          <Copy /> {t("table.copyPassword")}
                        </DropdownMenuItem>
                        {e.url && (
                          <DropdownMenuItem
                            render={<a href={hrefOf(e.url)} target="_blank" rel="noreferrer noopener" />}
                          >
                            <ExternalLink /> {t("table.openSite")}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={() => onDelete(e)}>
                          <Trash2 /> {t("common:actions.delete")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination pagination={pagination} itemLabel={t("table.itemLabel")} />
        </div>
      ) : (
        <EmptyState
          title={entries.length ? t("table.notFound") : t("table.empty")}
          onReset={hasFilters ? reset : undefined}
        />
      )}

      <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
        <ShieldCheck className="size-3.5" /> {t("table.onDemand")}
      </p>
    </div>
  );
}

/** Anneau de score (0–100) : vert, orange puis rouge. */
function ScoreRing({ value }: { value: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const tone = value >= 90 ? "stroke-emerald-500" : value >= 70 ? "stroke-amber-500" : "stroke-destructive";
  return (
    <span className="relative grid size-14 shrink-0 place-items-center">
      <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="26" cy="26" r={r} className="stroke-muted fill-none" strokeWidth="5" />
        <circle
          cx="26"
          cy="26"
          r={r}
          className={cn("fill-none transition-[stroke-dashoffset] duration-700", tone)}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
        />
      </svg>
      <span className="text-sm font-semibold tabular-nums">{value}</span>
    </span>
  );
}
