"use client";

import { MoreHorizontal, Pencil, Plus, Trash2, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { formatCents } from "@casier/core/amount";
import type { Rights } from "@casier/core/services";
import { Button } from "@casier/ui/components/button";
import {
  Empty,
  EmptyState,
  FilterBar,
  SearchField,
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Switch } from "@casier/ui/components/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useArticles } from "../application/use-articles";
import { ARTICLE_KINDS, type Article, type ArticleFilters, filterArticles, hasIssues } from "../domain/article";
// Types des textes de ce paquet, pour les écrans qui l’affichent (ex. Ventes).
import type {} from "../i18n/messages";
import { ArticleSheet } from "./article-sheet";

const NO_FILTERS: ArticleFilters = { query: "", kind: "all", issuesOnly: false };

type Form = { key: number; article?: Article };

/**
 * Onglet « Articles » (module réutilisable) : base article filtrable (genre, « En erreur »), activation en un clic,
 * ajout et modification en panneau latéral. Les droits viennent de l'écran qui l'affiche (`rights`).
 */
export function ArticlesTab({ rights }: { rights: Rights }) {
  const { t } = useTranslation(["articles", "common"]);
  const locale = useLocale();
  const { articles, add, update, setActive, remove, restore } = useArticles();
  const [filters, setFilters] = useState<ArticleFilters>(NO_FILTERS);
  const [form, setForm] = useState<Form | null>(null);

  const visible = filterArticles(articles, filters);
  const pagination = usePagination(visible);
  const issues = articles.filter(hasIssues).length;
  const hasFilters = Boolean(filters.query || filters.kind !== "all" || filters.issuesOnly);
  const change = (patch: Partial<ArticleFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    pagination.resetPage();
  };
  const kinds = [
    { value: "all", label: t("filters.allKinds") },
    ...ARTICLE_KINDS.map((value) => ({ value, label: t(`kindsPlural.${value}`) })),
  ];

  const destroy = (article: Article) => {
    remove(article.id);
    toast.success(t("tab.deleted"), {
      description: article.label,
      action: { label: t("common:actions.cancel"), onClick: () => restore(article) },
    });
  };

  return (
    <div className="grid content-start gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm tabular-nums">{t("tab.count", { count: visible.length })}</p>
        {rights.create && (
          <Button onClick={() => setForm({ key: Date.now() })}>
            <Plus /> {t("tab.create")}
          </Button>
        )}
      </div>

      <FilterBar>
        <SearchField value={filters.query} onChange={(query) => change({ query })} placeholder={t("tab.search")} />
        <Select
          items={kinds}
          value={filters.kind}
          onValueChange={(v) => v && change({ kind: v as ArticleFilters["kind"] })}
        >
          <SelectTrigger className="w-40" aria-label={t("fields.kind")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {kinds.map((k) => (
              <SelectItem key={k.value} value={k.value}>
                {k.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="flex h-9 items-center gap-2 rounded-md border px-3 text-sm">
          <Switch checked={filters.issuesOnly} onCheckedChange={(issuesOnly) => change({ issuesOnly })} />
          {t("filters.issues")}
          {issues > 0 && (
            <span className="rounded-full bg-amber-500/15 px-1.5 text-[11px] leading-5 font-semibold text-amber-700 tabular-nums dark:text-amber-400">
              {issues}
            </span>
          )}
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
                <TableHead className="w-40 pl-4">{t("fields.code")}</TableHead>
                <TableHead>{t("fields.label")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("fields.unit")}</TableHead>
                <TableHead className="hidden lg:table-cell">{t("fields.vatRate")}</TableHead>
                <TableHead className="text-right">{t("columns.unitPrice")}</TableHead>
                <TableHead className="w-20">{t("columns.active")}</TableHead>
                <TableHead className="w-12 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map((a) => {
                const issue = hasIssues(a);
                return (
                  <TableRow key={a.id} className={cn(!a.active && "text-muted-foreground")}>
                    <TableCell
                      className={cn("pl-4 font-mono text-xs", issue && "shadow-[inset_3px_0_0_var(--color-amber-500)]")}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {issue && (
                          <TriangleAlert
                            className="size-3.5 text-amber-600 dark:text-amber-400"
                            aria-label={t("tab.issue")}
                          />
                        )}
                        {a.code}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-72">
                      <span className="grid">
                        <span className="truncate font-medium">{a.label}</span>
                        {a.detail && <span className="text-muted-foreground truncate text-xs">{a.detail}</span>}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{t(`units.${a.unit}`)}</TableCell>
                    <TableCell className="hidden lg:table-cell">{t(`vatRates.${a.vatRate}`)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {a.unitPriceCents === null ? <Empty /> : formatCents(a.unitPriceCents, locale)}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={a.active}
                        disabled={!rights.update}
                        onCheckedChange={(on) => setActive(a.id, on)}
                        aria-label={t("tab.activeFor", { name: a.label })}
                      />
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {rights.update || rights.delete ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={t("tab.actionsFor", { name: a.label })}
                              />
                            }
                          >
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            {rights.update && (
                              <DropdownMenuItem onClick={() => setForm({ key: Date.now(), article: a })}>
                                <Pencil /> {t("common:actions.edit")}
                              </DropdownMenuItem>
                            )}
                            {rights.update && rights.delete && <DropdownMenuSeparator />}
                            {rights.delete && (
                              <DropdownMenuItem variant="destructive" onClick={() => destroy(a)}>
                                <Trash2 /> {t("common:actions.delete")}
                              </DropdownMenuItem>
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

      {form && (
        <ArticleSheet
          key={form.key}
          article={form.article}
          others={articles.filter((a) => a.id !== form.article?.id)}
          onClose={() => setForm(null)}
          onSave={(draft) => {
            if (form.article) {
              update(form.article.id, draft);
              toast.success(t("tab.updated"), { description: draft.label.trim() });
            } else {
              add(draft);
              toast.success(t("tab.created"), { description: draft.label.trim() });
            }
          }}
        />
      )}
    </div>
  );
}
