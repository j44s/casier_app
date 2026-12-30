"use client";

import { AlertTriangle, Eye, History, MoreHorizontal, RotateCcw, Search, Sparkles, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Initials } from "@casier/ui/components/initials";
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
import { Checkbox } from "@casier/ui/components/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@casier/ui/components/tooltip";
import { useEmptyTrash, usePurgeItems, useRestoreItems, useTrash } from "../application/use-trash";
import { extension, fileKind } from "../domain/format";
import { dateGroup, formatRelative } from "@casier/core/dates";
import type { DocSpace } from "../domain/private-folder";
import { useCurrentAccount } from "@casier/account/lib/profile-store";
import { daysLeft, type RestoreResult, TRASH_DAYS, type TrashEntry } from "../domain/trash";
import { cn } from "@casier/ui/lib/utils";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { intlLocale } from "@casier/core/i18n";

import { ItemIcon } from "./file-icon";
import { DocumentViewer } from "./viewer/document-viewer";
import { Origin, TrashHistory } from "./trash-history";
import { foldText } from "@casier/core/text";
import { useDocumentLabels } from "./use-labels";

const KINDS = ["image", "video", "audio", "pdf", "text"] as const;
const isKnownKind = (kind: string): kind is (typeof KINDS)[number] => KINDS.includes(kind as (typeof KINDS)[number]);

/** Résumé d'un élément : « Dossier · 3 fichiers · 2 Mo », « PDF · 120 Ko ». */
function useDescribe() {
  const { t } = useTranslation("documents");
  const labels = useDocumentLabels();
  return (e: TrashEntry) => {
    if (e.type === "folder") {
      return e.fileCount
        ? t("trash.folderSummary", { count: e.fileCount, size: labels.bytes(e.totalSize) })
        : t("trash.emptyFolder");
    }
    const kind = fileKind(e);
    const label = isKnownKind(kind) ? t(`trash.kinds.${kind}`) : extension(e.name) || t("trash.kinds.file");
    return t("trash.fileSummary", { kind: label, size: labels.bytes(e.size) });
  };
}

/** Couleur de l'échéance : vert, puis orange à 7 jours, rouge à 3 jours. */
function urgency(days: number) {
  if (days <= 3) return { ring: "stroke-destructive", text: "text-destructive" };
  if (days <= 7) return { ring: "stroke-amber-500", text: "text-amber-600 dark:text-amber-400" };
  return { ring: "stroke-emerald-500", text: "text-muted-foreground" };
}

/** Anneau qui se vide à mesure que l'effacement définitif approche. */
function Countdown({ trashedAt }: { trashedAt: number }) {
  const { t } = useTranslation("documents");
  const locale = useLocale();
  const days = daysLeft(trashedAt);
  const u = urgency(days);
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span tabIndex={0} className="flex items-center gap-2 rounded outline-none focus-visible:ring-2" />}
      >
        <svg viewBox="0 0 24 24" className="size-6 -rotate-90" aria-hidden>
          <circle cx="12" cy="12" r={r} className="stroke-muted fill-none" strokeWidth="3" />
          <circle
            cx="12"
            cy="12"
            r={r}
            className={cn("fill-none transition-[stroke-dashoffset]", u.ring)}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - days / TRASH_DAYS)}
          />
        </svg>
        <span className={cn("text-xs font-medium tabular-nums", u.text)}>
          {days === 0 ? t("trash.today") : t("trash.daysShort", { days })}
        </span>
      </TooltipTrigger>
      <TooltipContent>
        {days === 0
          ? t("trash.erasedToday")
          : t("trash.erasedIn", {
              count: days,
              date: new Date(trashedAt + TRASH_DAYS * 86_400_000).toLocaleDateString(intlLocale(locale), {
                day: "numeric",
                month: "long",
              }),
            })}
      </TooltipContent>
    </Tooltip>
  );
}

export function TrashView({
  space,
  onShow,
}: {
  space: DocSpace;
  /** Ouvre le dossier où un élément a été restauré, en le sélectionnant. */
  onShow: (folderId: string | null, itemId: string) => void;
}) {
  const { t } = useTranslation(["documents", "common"]);
  const locale = useLocale();
  const labels = useDocumentLabels();
  const describe = useDescribe();
  const account = useCurrentAccount();
  const guest = account.role === "invite";
  const { data: entries = [], isLoading } = useTrash(space);
  const restore = useRestoreItems();
  const purge = usePurgeItems();
  const empty = useEmptyTrash();

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState<Set<string>>(() => new Set());
  const [confirm, setConfirm] = useState<{ kind: "purge"; ids: string[] } | { kind: "empty" } | null>(null);
  const [preview, setPreview] = useState<TrashEntry | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const q = foldText(query.trim());
  const list = useMemo(
    () => entries.filter((e) => !q || foldText(`${e.name} ${e.fromPath.join(" ")} ${e.trashedByName}`).includes(q)),
    [entries, q],
  );
  const groups = useMemo(() => {
    const out: { label: string; items: TrashEntry[] }[] = [];
    for (const e of list) {
      const label = dateGroup(new Date(e.trashedAt).toISOString(), new Date(), locale);
      const last = out.at(-1);
      if (last?.label === label) last.items.push(e);
      else out.push({ label, items: [e] });
    }
    return out;
  }, [list, locale]);

  const totalSize = entries.reduce((n, e) => n + (e.type === "file" ? e.size : e.totalSize), 0);
  const soon = entries.filter((e) => daysLeft(e.trashedAt) <= 3);
  const canRestore = (e: TrashEntry) => !guest || e.trashedBy === account.id;
  const selectable = list.filter((e) => canRestore(e));
  const chosen = entries.filter((e) => selected.has(e.id));
  const allSelected = selectable.length > 0 && selectable.every((e) => selected.has(e.id));

  const mark = (ids: string[], on: boolean) =>
    setBusy((b) => {
      const n = new Set(b);
      ids.forEach((id) => (on ? n.add(id) : n.delete(id)));
      return n;
    });

  const doRestore = (ids: string[]) => {
    mark(ids, true);
    restore.mutate(ids, {
      onSuccess: announceRestore,
      onSettled: () => {
        mark(ids, false);
        setSelected((s) => new Set([...s].filter((id) => !ids.includes(id))));
      },
    });
  };

  const doPurge = (ids: string[]) => {
    mark(ids, true);
    purge.mutate(ids, {
      onSuccess: (n) => n && toast.success(t("trash.purged", { count: n })),
      onSettled: () => {
        mark(ids, false);
        setSelected((s) => new Set([...s].filter((id) => !ids.includes(id))));
      },
    });
  };

  /** Message après restauration : où l'élément est revenu, avec un lien pour y aller. */
  const announceRestore = (results: RestoreResult[]) => {
    if (!results.length) return;
    const first = results[0];
    const show = { label: t("common:actions.show"), onClick: () => onShow(first.item.parentId, first.item.id) };
    if (results.length > 1) {
      const moved = results.filter((r) => r.outcome !== "origin").length;
      toast.success(t("trash.restoredMany", { count: results.length }), {
        description: moved ? t("trash.restoredMoved", { count: moved }) : undefined,
        action: show,
      });
      return;
    }
    const name = first.item.name;
    const location = first.locationName;
    if (first.outcome === "origin") {
      toast.success(t("trash.restoredIn", { name, location }), { action: show });
    } else if (first.outcome === "recreated") {
      toast.success(t("trash.restored", { name }), {
        description: t("trash.restoredRecreated", { location }),
        action: show,
      });
    } else {
      toast.success(t("trash.restoredIn", { name, location }), {
        description: t("trash.restoredRelocated"),
        action: show,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="grid gap-2 p-4" aria-busy="true" aria-label={t("trash.loading")}>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="bg-muted h-14 animate-pulse rounded-xl" style={{ opacity: 1 - i * 0.15 }} />
        ))}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* ---------- en-tête ---------- */}
      <div className="flex flex-wrap items-center gap-4 px-1 py-5">
        <span className="bg-muted grid size-12 shrink-0 place-items-center rounded-2xl">
          <Trash2 className="text-muted-foreground size-6" />
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <h2 className="text-xl font-semibold tracking-tight">{t("trash.title")}</h2>
          <p className="text-muted-foreground text-sm">
            {entries.length ? `${t("trash.summary", { count: entries.length, size: labels.bytes(totalSize) })} · ` : ""}
            {t("trash.retention", { days: TRASH_DAYS })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setHistoryOpen(true)}>
            <History /> {t("trash.history")}
          </Button>
          {entries.length > 0 && (
            <label className="bg-muted/60 focus-within:ring-ring/50 flex h-8 w-full items-center gap-1.5 rounded-md border px-2 focus-within:ring-[3px] sm:w-56">
              <Search className="text-muted-foreground size-3.5 shrink-0" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("trash.search")}
                aria-label={t("trash.search")}
                className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </label>
          )}
          {entries.length > 0 && !guest && (
            <Button variant="outline" size="sm" onClick={() => setConfirm({ kind: "empty" })}>
              <Trash2 /> {t("trash.empty")}
            </Button>
          )}
        </div>
      </div>

      {soon.length > 0 && !guest && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm">
          <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="min-w-0 flex-1">
            <span className="font-medium">{t("trash.soon", { count: soon.length })}</span>
            <span className="text-muted-foreground">{t("trash.soonHint")}</span>
          </p>
          <Button size="sm" variant="outline" onClick={() => doRestore(soon.map((e) => e.id))}>
            <RotateCcw /> {t("trash.restoreAll")}
          </Button>
        </div>
      )}

      {/* ---------- liste ---------- */}
      {entries.length === 0 ? (
        <EmptyTrash space={space} />
      ) : list.length === 0 ? (
        <p className="text-muted-foreground py-16 text-center text-sm">{t("trash.noMatch", { query })}</p>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto pb-24">
          <div className="text-muted-foreground hidden items-center gap-3 border-b px-3 pb-2 text-xs font-medium md:flex">
            <Checkbox
              checked={allSelected}
              indeterminate={!allSelected && selectable.some((e) => selected.has(e.id))}
              disabled={!selectable.length}
              onCheckedChange={(on) => setSelected(on ? new Set(selectable.map((e) => e.id)) : new Set())}
              aria-label={t("trash.selectAll")}
            />
            <span className="flex-1">{t("trash.columns.name")}</span>
            <span className="w-64 lg:w-80">{t("trash.columns.origin")}</span>
            <span className="w-44">{t("trash.columns.trashedBy")}</span>
            <span className="w-20">{t("trash.columns.left")}</span>
            <span className="w-32" />
          </div>
          {groups.map((g) => (
            <section key={g.label} aria-label={g.label}>
              <h3 className="text-muted-foreground bg-background/90 sticky top-0 z-[1] px-3 pt-4 pb-1.5 text-xs font-semibold tracking-wide uppercase backdrop-blur">
                {g.label}
              </h3>
              <ul className="grid gap-1">
                {g.items.map((e) => {
                  const isBusy = busy.has(e.id);
                  const allowed = canRestore(e);
                  return (
                    <li
                      key={e.id}
                      className={cn(
                        "group hover:bg-muted/50 flex flex-wrap items-center gap-3 rounded-xl px-3 py-2.5 transition-all md:flex-nowrap",
                        selected.has(e.id) && "bg-primary/5 hover:bg-primary/10",
                        isBusy && "pointer-events-none scale-[0.99] opacity-40",
                      )}
                    >
                      <Checkbox
                        checked={selected.has(e.id)}
                        disabled={!allowed}
                        onCheckedChange={() =>
                          setSelected((s) => {
                            const n = new Set(s);
                            if (n.has(e.id)) n.delete(e.id);
                            else n.add(e.id);
                            return n;
                          })
                        }
                        aria-label={t("trash.select", { name: e.name })}
                      />
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-white/50 opacity-80 grayscale-[35%] dark:bg-white/5">
                        <ItemIcon item={e} className="h-6 w-7" />
                      </span>
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className="truncate font-medium" title={e.name}>
                          {e.name}
                        </span>
                        <span className="text-muted-foreground truncate text-xs">{describe(e)}</span>
                      </span>
                      <span className="hidden w-64 min-w-0 md:block lg:w-80">
                        <Origin path={e.fromPath} space={space} />
                      </span>
                      <span className="hidden w-44 min-w-0 items-center gap-2 md:flex">
                        <Initials name={e.trashedByName} className="size-6 text-[9px] ring-0" />
                        <span className="grid min-w-0">
                          <span className="truncate text-xs font-medium">
                            {e.trashedBy === account.id ? t("trash.you") : e.trashedByName}
                          </span>
                          <span className="text-muted-foreground truncate text-[11px]">
                            {formatRelative(new Date(e.trashedAt).toISOString(), new Date(), locale)}
                          </span>
                        </span>
                      </span>
                      <span className="w-20">
                        <Countdown trashedAt={e.trashedAt} />
                      </span>
                      <span className="ml-auto flex w-32 items-center justify-end gap-1">
                        {allowed ? (
                          <Button size="sm" variant="ghost" onClick={() => doRestore([e.id])}>
                            <RotateCcw /> {t("trash.restore")}
                          </Button>
                        ) : (
                          <span className="text-muted-foreground text-xs" title={t("trash.readOnlyHint")}>
                            {t("trash.readOnly")}
                          </span>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={t("trash.moreActions", { name: e.name })}
                              />
                            }
                          >
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            {e.type === "file" && (
                              <DropdownMenuItem onClick={() => setPreview(e)}>
                                <Eye /> {t("trash.preview")}
                              </DropdownMenuItem>
                            )}
                            {allowed && (
                              <DropdownMenuItem onClick={() => doRestore([e.id])}>
                                <RotateCcw /> {t("trash.restore")}
                              </DropdownMenuItem>
                            )}
                            {!guest && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => setConfirm({ kind: "purge", ids: [e.id] })}
                                >
                                  <Trash2 /> {t("trash.purge")}
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* ---------- barre de sélection ---------- */}
      {chosen.length > 0 && (
        <div className="bg-popover animate-in fade-in-0 slide-in-from-bottom-4 fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-2xl border p-2 pl-4 shadow-2xl">
          <span className="text-sm font-medium tabular-nums">
            {t("common:filters.selected", { count: chosen.length })}
          </span>
          <Button size="sm" onClick={() => doRestore(chosen.map((e) => e.id))}>
            <RotateCcw /> {t("trash.restore")}
          </Button>
          {!guest && (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setConfirm({ kind: "purge", ids: chosen.map((e) => e.id) })}
            >
              <Trash2 /> {t("trash.purge")}
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={t("trash.deselect")}
            onClick={() => setSelected(new Set())}
          >
            <X />
          </Button>
        </div>
      )}

      <AlertDialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.kind === "empty" ? t("trash.confirmEmpty") : t("trash.confirmPurge")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "empty"
                ? t("trash.confirmEmptyText", { count: entries.length, size: labels.bytes(totalSize) })
                : confirm?.ids.length === 1
                  ? t("trash.confirmPurgeOne", { name: entries.find((e) => e.id === confirm.ids[0])?.name ?? "" })
                  : t("trash.confirmPurgeMany", { count: confirm?.ids.length ?? 0 })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common:actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (confirm?.kind === "empty") {
                  empty.mutate(space, {
                    onSuccess: ({ purged }) =>
                      toast.success(t("trash.emptied"), {
                        description: t("trash.emptiedDetail", { count: purged }),
                      }),
                  });
                  setSelected(new Set());
                } else if (confirm) doPurge(confirm.ids);
                setConfirm(null);
              }}
            >
              {confirm?.kind === "empty" ? t("trash.empty") : t("trash.purge")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <TrashHistory
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        space={space}
        entries={entries}
        canRestore={canRestore}
        busy={busy}
        onRestore={doRestore}
      />

      <DocumentViewer
        items={preview ? [preview] : []}
        index={preview ? 0 : null}
        onIndexChange={(i) => i === null && setPreview(null)}
      />
    </div>
  );
}

function EmptyTrash({ space }: { space: DocSpace }) {
  const { t } = useTranslation("documents");
  return (
    <div className="text-muted-foreground grid flex-1 place-content-center justify-items-center px-6 py-16 text-center">
      <div className="relative mb-6" aria-hidden>
        <span className="bg-muted/70 grid size-24 place-items-center rounded-full">
          <Trash2 className="size-10 opacity-60" />
        </span>
        <Sparkles className="absolute -top-1 -right-2 size-6 text-amber-400" />
        <Sparkles className="absolute bottom-1 -left-3 size-4 text-sky-400" />
      </div>
      <p className="text-foreground mb-1 text-lg font-bold">{t("trash.emptyTitle")}</p>
      <p className="max-w-sm text-sm">{t("trash.emptyHint", { context: space, days: TRASH_DAYS })}</p>
    </div>
  );
}
