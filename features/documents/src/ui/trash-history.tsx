"use client";

import { ChevronRight, Flame, History, Hourglass, House, Lock, RotateCcw, Search, Trash2 } from "lucide-react";
import { type ComponentType, useMemo, useState } from "react";

import { Button } from "@casier/ui/components/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@casier/ui/components/sheet";
import { useTrashHistory } from "../application/use-trash";
import type { DocSpace } from "../domain/private-folder";
import { useCurrentAccount } from "@casier/account/lib/profile-store";
import { daysLeft, TRASH_DAYS, type TrashEntry, type TrashEvent } from "../domain/trash";
import type { Item } from "../domain/item";
import { cn } from "@casier/ui/lib/utils";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { formatNumber, intlLocale, type Locale } from "@casier/core/i18n";

import { ItemIcon } from "./file-icon";
import { foldText } from "@casier/core/text";

/** Chemin d'origine : « Maison › Clients › Durand ». */
export function Origin({ path, space }: { path: string[]; space: DocSpace }) {
  const { t } = useTranslation("documents");
  const RootIcon = space === "private" ? Lock : House;
  return (
    <span className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs" title={path.join(" › ")}>
      <RootIcon className="size-3.5 shrink-0" aria-label={t("trashHistory.space", { context: space })} />
      {path.map((name, i) => (
        <span key={i} className="flex min-w-0 items-center gap-1">
          <ChevronRight className="size-3 shrink-0 opacity-60" />
          <span className={cn("truncate", i === path.length - 1 && "text-foreground font-medium")}>{name}</span>
        </span>
      ))}
      {path.length === 0 && <span>{t("trashHistory.root")}</span>}
    </span>
  );
}

/* ---------- regroupement ---------- */

type Filter = "all" | "trash" | "restore" | "gone";

const FILTERS: {
  key: Exclude<Filter, "all">;
  icon: ComponentType<{ className?: string }>;
  tone: string;
}[] = [
  { key: "trash", icon: Trash2, tone: "text-slate-600 dark:text-slate-300 bg-slate-500/10" },
  {
    key: "restore",
    icon: RotateCcw,
    tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
  },
  { key: "gone", icon: Flame, tone: "text-destructive bg-destructive/10" },
];

const matches = (e: TrashEvent, f: Filter) =>
  f === "all" || (f === "gone" ? e.action === "purge" || e.action === "expire" : e.action === f);

/** Une ligne de la frise : un événement, ou un « vider la corbeille » qui en regroupe plusieurs. */
type Row = { kind: "event"; event: TrashEvent } | { kind: "empty"; events: TrashEvent[] };

function toRows(events: TrashEvent[]): Row[] {
  const rows: Row[] = [];
  for (const e of events) {
    const last = rows.at(-1);
    const head = last?.kind === "empty" ? last.events[0] : last?.event;
    if (e.reason === "empty" && head?.reason === "empty" && head.by === e.by && Math.abs(head.at - e.at) < 5_000) {
      if (last!.kind === "empty") last!.events.push(e);
      else rows[rows.length - 1] = { kind: "empty", events: [head, e] };
    } else rows.push({ kind: "event", event: e });
  }
  return rows;
}

const atOf = (r: Row) => (r.kind === "event" ? r.event.at : r.events[0].at);

const DAY = 86_400_000;
const startOfDay = (t: number) => new Date(new Date(t).setHours(0, 0, 0, 0)).getTime();
/** En-tête d'un jour : « Aujourd'hui », « Hier », sinon la date (jour de la semaine si moins d'une semaine). */
function dayLabel(at: number, locale: Locale, labels: { today: string; yesterday: string }) {
  const diff = Math.round((startOfDay(Date.now()) - startOfDay(at)) / DAY);
  if (diff === 0) return labels.today;
  if (diff === 1) return labels.yesterday;
  const d = new Date(at);
  return d.toLocaleDateString(intlLocale(locale), {
    weekday: diff < 7 ? "long" : undefined,
    day: "numeric",
    month: "long",
    year: d.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}
const hour = (at: number, locale: Locale) =>
  new Date(at).toLocaleTimeString(intlLocale(locale), { hour: "2-digit", minute: "2-digit" });

const asItem = (e: TrashEvent) => ({ id: e.itemId, name: e.name, type: e.itemType, mime: e.mime }) as Item;

const ACTION: Record<TrashEvent["action"], { icon: ComponentType<{ className?: string }>; dot: string }> = {
  trash: { icon: Trash2, dot: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" },
  restore: { icon: RotateCcw, dot: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
  purge: { icon: Flame, dot: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  expire: { icon: Hourglass, dot: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
};

/* ---------- panneau ---------- */

export function TrashHistory({
  open,
  onOpenChange,
  space,
  entries,
  canRestore,
  busy,
  onRestore,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  space: DocSpace;
  /** Contenu actuel de la corbeille : pour proposer « Restaurer » sur ce qui y est encore. */
  entries: TrashEntry[];
  canRestore: (e: TrashEntry) => boolean;
  busy: Set<string>;
  onRestore: (ids: string[]) => void;
}) {
  const { t } = useTranslation(["documents", "common"]);
  const locale = useLocale();
  const { data: events = [], isLoading } = useTrashHistory(space, open);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.key, events.filter((e) => matches(e, f.key)).length])),
    [events],
  );
  const q = foldText(query.trim());
  const rows = useMemo(() => {
    const list = events.filter(
      (e) => matches(e, filter) && (!q || foldText(`${e.name} ${e.fromPath.join(" ")} ${e.byName ?? ""}`).includes(q)),
    );
    const out: { label: string; rows: Row[] }[] = [];
    const labels = { today: t("common:dates.groups.today"), yesterday: t("common:dates.groups.yesterday") };
    for (const r of toRows(list)) {
      const label = dayLabel(atOf(r), locale, labels);
      const last = out.at(-1);
      if (last?.label === label) last.rows.push(r);
      else out.push({ label, rows: [r] });
    }
    return out;
  }, [events, filter, q, locale, t]);

  // « Restaurer » seulement sur la dernière mise à la corbeille d'un élément qui y est encore.
  const inTrash = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);
  const latest = useMemo(() => {
    const seen = new Set<string>();
    const ids = new Set<string>();
    for (const e of events) {
      if (seen.has(e.itemId)) continue;
      seen.add(e.itemId);
      if (e.action === "trash") ids.add(e.id);
    }
    return ids;
  }, [events]);

  const deleted = counts.trash ?? 0;
  const rate = deleted ? Math.round(((counts.restore ?? 0) / deleted) * 100) : 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        <SheetHeader className="gap-4 border-b px-6 py-5 pr-12">
          <div className="flex items-center gap-3">
            <span className="bg-muted grid size-10 shrink-0 place-items-center rounded-xl">
              <History className="text-muted-foreground size-5" />
            </span>
            <div className="grid min-w-0 gap-0.5">
              <SheetTitle className="text-lg font-semibold">{t("trashHistory.title")}</SheetTitle>
              <SheetDescription>{t("trashHistory.description", { context: space })}</SheetDescription>
            </div>
          </div>

          {/* Chiffres clés, qui servent aussi de filtres. */}
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={t("trashHistory.filterBy")}>
            {FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(active ? "all" : f.key)}
                  className={cn(
                    "hover:bg-muted/60 focus-visible:ring-ring/50 grid gap-1 rounded-xl border p-3 text-left transition-all outline-none focus-visible:ring-[3px]",
                    active && "border-foreground/30 bg-muted/60 shadow-sm",
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <span className={cn("grid size-5 place-items-center rounded-md", f.tone)}>
                      <f.icon className="size-3" />
                    </span>
                    <span className="text-muted-foreground text-xs font-medium">
                      {t(`trashHistory.filters.${f.key}`)}
                    </span>
                  </span>
                  <span className="text-xl font-semibold tabular-nums">{isLoading ? "–" : counts[f.key]}</span>
                </button>
              );
            })}
          </div>
          {deleted > 0 && (
            <div className="grid gap-1.5">
              <div className="text-muted-foreground flex justify-between text-xs">
                <span>{t("trashHistory.rate")}</span>
                <span className="text-foreground font-medium tabular-nums">
                  {formatNumber(locale, rate / 100, { style: "percent" })}
                </span>
              </div>
              <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                  style={{ width: `${Math.min(rate, 100)}%` }}
                />
              </div>
            </div>
          )}

          <label className="bg-muted/60 focus-within:ring-ring/50 flex h-8 items-center gap-1.5 rounded-md border px-2 focus-within:ring-[3px]">
            <Search className="text-muted-foreground size-3.5 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("trashHistory.searchPlaceholder")}
              aria-label={t("trashHistory.search")}
              className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">
          {isLoading ? (
            <div className="grid gap-3 pt-6" aria-busy="true" aria-label={t("trashHistory.loading")}>
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex gap-3" style={{ opacity: 1 - i * 0.14 }}>
                  <span className="bg-muted size-8 shrink-0 animate-pulse rounded-full" />
                  <span className="bg-muted h-16 flex-1 animate-pulse rounded-xl" />
                </div>
              ))}
            </div>
          ) : rows.length === 0 ? (
            <div className="text-muted-foreground grid justify-items-center gap-2 py-20 text-center text-sm">
              <span className="bg-muted/70 grid size-14 place-items-center rounded-full">
                <History className="size-6 opacity-60" />
              </span>
              {events.length === 0 ? (
                <>
                  <p className="text-foreground font-medium">{t("trashHistory.none")}</p>
                  <p className="max-w-xs">{t("trashHistory.noneHint")}</p>
                </>
              ) : (
                <p>{t("trashHistory.noMatch")}</p>
              )}
            </div>
          ) : (
            rows.map((g) => (
              <section key={g.label} aria-label={g.label}>
                <h3 className="text-muted-foreground bg-background/90 sticky top-0 z-[2] pt-5 pb-2 text-xs font-semibold tracking-wide uppercase backdrop-blur first-letter:uppercase">
                  {g.label}
                </h3>
                <ol className="grid">
                  {g.rows.map((r, i) => (
                    <li key={r.kind === "event" ? r.event.id : r.events[0].id} className="relative flex gap-3 pb-4">
                      {i < g.rows.length - 1 && (
                        <span aria-hidden className="bg-border absolute top-9 bottom-0 left-4 w-px" />
                      )}
                      {r.kind === "event" ? (
                        <EventRow
                          e={r.event}
                          space={space}
                          entry={latest.has(r.event.id) ? inTrash.get(r.event.itemId) : undefined}
                          canRestore={canRestore}
                          busy={busy}
                          onRestore={onRestore}
                        />
                      ) : (
                        <EmptyRow events={r.events} />
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            ))
          )}
          {events.length > 0 && !isLoading && (
            <p className="text-muted-foreground pt-4 text-center text-xs">
              {t("trashHistory.autoErase", { days: TRASH_DAYS })}
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- lignes ---------- */

/** Auteur d'un événement : « Vous » ou son nom, et le contexte de traduction du verbe (« avez » / « a »). */
function useWho() {
  const { t } = useTranslation("documents");
  const account = useCurrentAccount();
  return (e: TrashEvent) => {
    const you = e.by === account.id;
    return {
      name: you ? t("trashHistory.you") : (e.byName ?? t("trashHistory.someone")),
      context: you ? "you" : undefined,
    };
  };
}

function Dot({ action }: { action: TrashEvent["action"] }) {
  const { icon: Icon, dot } = ACTION[action];
  return (
    <span className={cn("ring-background z-[1] grid size-8 shrink-0 place-items-center rounded-full ring-4", dot)}>
      <Icon className="size-3.5" />
    </span>
  );
}

function EventRow({
  e,
  space,
  entry,
  canRestore,
  busy,
  onRestore,
}: {
  e: TrashEvent;
  space: DocSpace;
  /** Élément encore dans la corbeille, si cet événement est sa dernière suppression. */
  entry?: TrashEntry;
  canRestore: (e: TrashEntry) => boolean;
  busy: Set<string>;
  onRestore: (ids: string[]) => void;
}) {
  const { t } = useTranslation("documents");
  const locale = useLocale();
  const who = useWho()(e);
  const sentence = t(`trashHistory.did.${e.action === "expire" ? "purge" : e.action}`, { context: who.context });
  const location = e.location ?? "";
  const detail =
    e.action === "restore"
      ? e.outcome === "origin"
        ? t("trashHistory.backIn", { location })
        : e.outcome === "recreated"
          ? t("trashHistory.recreated", { location })
          : t("trashHistory.relocated", { location })
      : e.action === "expire"
        ? t("trashHistory.expired", { days: TRASH_DAYS })
        : null;

  return (
    <>
      <Dot action={e.action} />
      <div className="grid min-w-0 flex-1 gap-1.5 pt-1">
        <p className="flex items-baseline gap-2 text-sm">
          <span className="min-w-0 flex-1">
            {e.action === "expire" ? (
              <span className="font-medium">{t("trashHistory.autoErased")}</span>
            ) : (
              <>
                <span className="font-medium">{who.name}</span>{" "}
                <span className="text-muted-foreground">{sentence}</span>
              </>
            )}
          </span>
          <time className="text-muted-foreground shrink-0 text-xs tabular-nums" dateTime={new Date(e.at).toISOString()}>
            {hour(e.at, locale)}
          </time>
        </p>
        <div
          className={cn(
            "bg-card flex items-center gap-3 rounded-xl border px-3 py-2",
            (e.action === "purge" || e.action === "expire") && "border-dashed opacity-80",
          )}
        >
          <ItemIcon item={asItem(e)} className={cn("h-6 w-6", e.action !== "restore" && "grayscale-[35%]")} />
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span
              className={cn(
                "truncate text-sm font-medium",
                (e.action === "purge" || e.action === "expire") && "decoration-muted-foreground/60 line-through",
              )}
              title={e.name}
            >
              {e.name}
            </span>
            <Origin path={e.fromPath} space={space} />
          </span>
          {e.itemType === "folder" && e.fileCount > 0 && (
            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
              {t("trashHistory.files", { count: e.fileCount })}
            </span>
          )}
        </div>
        {detail && <p className="text-muted-foreground text-xs">{detail}</p>}
        {entry && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-xs">
              {t("trashHistory.stillInTrash", { days: daysLeft(entry.trashedAt) })}
            </span>
            {canRestore(entry) && (
              <Button
                size="xs"
                variant="outline"
                className="ml-auto"
                disabled={busy.has(entry.id)}
                onClick={() => onRestore([entry.id])}
              >
                <RotateCcw /> {t("trash.restore")}
              </Button>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function EmptyRow({ events }: { events: TrashEvent[] }) {
  const { t } = useTranslation("documents");
  const locale = useLocale();
  const who = useWho()(events[0]);
  const files = events.reduce((n, e) => n + e.fileCount, 0);
  return (
    <>
      <Dot action="purge" />
      <div className="grid min-w-0 flex-1 gap-1.5 pt-1">
        <p className="flex items-baseline gap-2 text-sm">
          <span className="min-w-0 flex-1">
            <span className="font-medium">{who.name}</span>{" "}
            <span className="text-muted-foreground">{t("trashHistory.did.empty", { context: who.context })}</span>
          </span>
          <time className="text-muted-foreground shrink-0 text-xs tabular-nums">{hour(events[0].at, locale)}</time>
        </p>
        <details className="group bg-card rounded-xl border border-dashed">
          <summary className="hover:bg-muted/50 flex cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2 text-sm [&::-webkit-details-marker]:hidden">
            <ChevronRight className="text-muted-foreground size-4 transition-transform group-open:rotate-90" />
            <span className="flex-1">{t("trashHistory.erased", { count: events.length })}</span>
            {files > 0 && (
              <span className="text-muted-foreground text-xs tabular-nums">
                {t("trashHistory.files", { count: files })}
              </span>
            )}
          </summary>
          <ul className="grid gap-1 border-t px-3 py-2">
            {events.map((e) => (
              <li key={e.id} className="flex min-w-0 items-center gap-2 text-xs">
                <ItemIcon item={asItem(e)} className="h-4 w-4 shrink-0 grayscale-[35%]" />
                <span className="truncate line-through decoration-muted-foreground/60" title={e.name}>
                  {e.name}
                </span>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </>
  );
}
