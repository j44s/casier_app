"use client";

import { ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useNews } from "@casier/actualites/application/use-news";
import type { NewsItem } from "@casier/actualites/domain/news";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@casier/ui/components/alert-dialog";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { PageStack } from "@casier/ui/components/page-stack";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Sheet, SheetContent } from "@casier/ui/components/sheet";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { NewsForm } from "./ui/news-form";
import { NewsRow } from "./ui/news-row";

const PAGE_SIZES = [10, 20, 50];

/** Paramètres : créer, modifier et supprimer les actualités affichées sur l'accueil et la page « Actualités ». */
export default function NewsAdminPage() {
  const { t } = useTranslation(["gestion-actualites", "common"]);
  const { news, save, remove, reset } = useNews();
  const [sheetOpen, setSheetOpen] = useState(false);
  // Conservée après fermeture pour que le contenu reste affiché pendant l'animation de sortie.
  const [editing, setEditing] = useState<NewsItem | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [toDelete, setToDelete] = useState<NewsItem | null>(null);
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(0);

  const open = (item: NewsItem | null) => {
    setEditing(item);
    setFormKey((k) => k + 1); // formulaire réinitialisé à chaque ouverture
    setSheetOpen(true);
  };

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return news.filter(
      (n) => (!q || `${n.title} ${n.excerpt}`.toLowerCase().includes(q)) && (!date || n.date === date),
    );
  }, [news, query, date]);

  const pageCount = Math.max(1, Math.ceil(list.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const rows = list.slice(current * pageSize, (current + 1) * pageSize);
  const filtered = Boolean(query.trim() || date);

  const togglePublished = (n: NewsItem) => {
    const published = n.published === false;
    save({ ...n, published });
    toast.success(published ? t("toasts.publishedOn") : t("toasts.publishedOff"), { description: n.title });
  };

  return (
    <PageStack>
      <div className="grid page-container gap-6 py-8">
        <h1 className="sr-only">{t("page.title")}</h1>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="bg-muted/60 focus-within:ring-ring/50 flex h-9 w-full items-center gap-2 rounded-md border px-3 focus-within:ring-[3px] sm:w-72">
              <Search className="text-muted-foreground size-4 shrink-0" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={t("page.search")}
                aria-label={t("page.search")}
                className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </label>
            <div className="flex items-center gap-1">
              <Input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setPage(0);
                }}
                aria-label={t("page.publicationDate")}
                title={t("page.publicationDate")}
                className={cn("h-9 w-44", !date && "text-muted-foreground")}
              />
              {date && (
                <Button variant="ghost" size="icon-sm" aria-label={t("page.clearDate")} onClick={() => setDate("")}>
                  <X />
                </Button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <p className="text-muted-foreground text-sm">{t("page.count", { count: list.length })}</p>
            <Button onClick={() => open(null)}>
              <Plus /> {t("page.add")}
            </Button>
          </div>
        </div>

        {list.length ? (
          <div className="bg-card overflow-hidden rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="w-28 pl-4">
                    <span className="sr-only">{t("columns.illustration")}</span>
                  </TableHead>
                  <TableHead className="w-44">{t("columns.publication")}</TableHead>
                  <TableHead>{t("columns.title")}</TableHead>
                  <TableHead className="hidden w-52 lg:table-cell">{t("columns.activities")}</TableHead>
                  <TableHead className="hidden w-60 xl:table-cell">{t("columns.conditions")}</TableHead>
                  <TableHead className="w-32 pr-4">
                    <span className="sr-only">{t("columns.actions")}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((n) => (
                  <NewsRow
                    key={n.id}
                    news={n}
                    onEdit={() => open(n)}
                    onDelete={() => setToDelete(n)}
                    onTogglePublished={() => togglePublished(n)}
                  />
                ))}
              </TableBody>
            </Table>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
              <div className="text-muted-foreground flex items-center gap-2">
                <span>{t("common:table.show")}</span>
                <Select
                  items={PAGE_SIZES.map((s) => ({ value: String(s), label: String(s) }))}
                  value={String(pageSize)}
                  onValueChange={(v) => {
                    if (!v) return;
                    setPageSize(Number(v));
                    setPage(0);
                  }}
                >
                  <SelectTrigger size="sm" className="w-20" aria-label={t("page.perPage")}>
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
                <span>{t("common:table.perPage")}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground tabular-nums">
                  {t("common:table.range", {
                    from: current * pageSize + 1,
                    to: current * pageSize + rows.length,
                    total: list.length,
                  })}
                </span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={t("common:table.previousPage")}
                  disabled={current === 0}
                  onClick={() => setPage(current - 1)}
                >
                  <ChevronLeft />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={t("common:table.nextPage")}
                  disabled={current >= pageCount - 1}
                  onClick={() => setPage(current + 1)}
                >
                  <ChevronRight />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-muted-foreground rounded-xl border border-dashed px-6 py-14 text-center">
            <p className="text-foreground font-semibold">{filtered ? t("page.emptyFiltered") : t("page.empty")}</p>
            {!filtered && (
              <Button variant="link" onClick={() => open(null)}>
                {t("page.createFirst")}
              </Button>
            )}
          </div>
        )}

        <div>
          <Button
            variant="ghost"
            className="text-muted-foreground"
            onClick={() => {
              reset();
              toast.success(t("page.resetDone"));
            }}
          >
            {t("page.reset")}
          </Button>
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
          <NewsForm
            key={formKey}
            initial={editing ?? undefined}
            onCancel={() => setSheetOpen(false)}
            onSave={(item) => {
              save(item);
              toast.success(editing ? t("toasts.updated") : t("toasts.added"), {
                description: item.published === false ? t("toasts.hiddenHint") : undefined,
              });
              setSheetOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>

      <AlertDialog open={toDelete !== null} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("delete.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("delete.description", { title: toDelete?.title ?? "" })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common:actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (toDelete) remove(toDelete.id);
                toast.success(t("toasts.deleted"));
                setToDelete(null);
              }}
            >
              {t("common:actions.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageStack>
  );
}
