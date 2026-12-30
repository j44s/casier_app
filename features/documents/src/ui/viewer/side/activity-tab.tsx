"use client";

import {
  Banknote,
  Eye,
  EyeOff,
  FolderInput,
  Mail,
  Pencil,
  RotateCcw,
  Scissors,
  Tag,
  Eraser,
  TextCursorInput,
  Trash2,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { Fragment, useState } from "react";

import { Skeleton } from "@casier/ui/components/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@casier/ui/components/toggle-group";
import { localDay } from "@casier/core/dates";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useActivity } from "../../../application/use-activity";
import {
  ACTIVITY_FILTERS,
  type Activity,
  type ActivityFilter,
  type ActivityKind,
  type FieldChange,
  matchesFilter,
} from "../../../domain/activity";
import type { Item } from "../../../domain/item";
import { lifecycleOf } from "../../../domain/lifecycle";
import { LifecycleView } from "./lifecycle-view";
import { useFormatters } from "./use-formatters";

type Tone = "neutral" | "primary" | "success" | "info" | "danger";

const KIND_STYLE: Record<ActivityKind, { icon: LucideIcon; tone: Tone }> = {
  deposited: { icon: Upload, tone: "neutral" },
  split: { icon: Scissors, tone: "neutral" },
  qualified: { icon: Tag, tone: "primary" },
  updated: { icon: Pencil, tone: "primary" },
  unqualified: { icon: Eraser, tone: "neutral" },
  paid: { icon: Banknote, tone: "success" },
  renamed: { icon: TextCursorInput, tone: "neutral" },
  moved: { icon: FolderInput, tone: "neutral" },
  seen: { icon: Eye, tone: "success" },
  unseen: { icon: EyeOff, tone: "neutral" },
  emailed: { icon: Mail, tone: "info" },
  trashed: { icon: Trash2, tone: "danger" },
  restored: { icon: RotateCcw, tone: "neutral" },
};

const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-primary/10 text-primary",
  success: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  info: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
  danger: "bg-destructive/10 text-destructive",
};

/** Nombre de modifications visibles avant « Voir N autres modifications ». */
const CHANGES_SHOWN = 3;

const VIEWS = ["lifecycle", "journal"] as const;
type View = (typeof VIEWS)[number];

/**
 * Onglet « Activités », deux vues :
 * - « Cycle de vie » (par défaut) : les grandes étapes du document, faites, en cours ou à venir (`domain/lifecycle.ts`) ;
 * - « Journal » : tout ce que le serveur a écrit (dépôt, qualification, modifications, paiement, envois,
 *   corbeille…), du plus récent au plus ancien, groupé par jour, avec des filtres.
 */
export function ActivityTab({ item }: { item: Item }) {
  const { t } = useTranslation("documents");
  const f = useFormatters();
  const { data, isLoading, isError } = useActivity(item.id);
  const [view, setView] = useState<View>("lifecycle");
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const visible = (data ?? []).filter((a) => matchesFilter(a, filter));
  // Facture client : le paiement est un encaissement.
  const context = item.qualification?.type === "facture-client" ? "receivable" : undefined;

  const journal = (
    <>
      <ToggleGroup
        aria-label={t("activity.label")}
        variant="outline"
        size="sm"
        value={[filter]}
        onValueChange={(v) => v[0] && setFilter(v[0] as ActivityFilter)}
        className="flex-wrap"
      >
        {ACTIVITY_FILTERS.map((id) => (
          <ToggleGroupItem
            key={id}
            value={id}
            className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary rounded-full px-3"
          >
            {t(`activity.filters.${id}`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {isLoading ? (
        <Skeletons />
      ) : isError ? (
        <p className="text-destructive text-sm">{t("activity.error")}</p>
      ) : visible.length === 0 ? (
        <p className="text-muted-foreground py-6 text-center text-sm">{t("activity.empty")}</p>
      ) : (
        <ol aria-label={t("activity.label")} className="grid">
          {visible.map((a, i) => {
            const heading = f.dayHeading(a.at);
            const newDay = i === 0 || f.dayHeading(visible[i - 1]!.at) !== heading;
            return (
              <Fragment key={a.id}>
                {newDay && (
                  <li
                    aria-hidden
                    className={cn("text-muted-foreground pb-3 text-xs font-medium first-letter:uppercase", i && "pt-2")}
                  >
                    {heading}
                  </li>
                )}
                <ActivityRow activity={a} last={i === visible.length - 1} context={context} />
              </Fragment>
            );
          })}
        </ol>
      )}
    </>
  );

  return (
    <div className="grid content-start gap-5 px-5 py-5">
      <div role="tablist" aria-label={t("activity.label")} className="bg-muted grid grid-cols-2 rounded-lg p-1">
        {VIEWS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={cn("rounded-md px-3 py-1.5 text-sm font-medium transition-colors", {
              "bg-background text-foreground shadow-sm": view === id,
              "text-muted-foreground hover:text-foreground": view !== id,
            })}
          >
            {t(`activity.views.${id}`)}
          </button>
        ))}
      </div>

      {view === "lifecycle" ? (
        isLoading ? (
          <Skeletons />
        ) : (
          <LifecycleView
            lifecycle={lifecycleOf(item, data ?? [], localDay(new Date()))}
            invoice={Boolean(item.qualification?.invoice)}
            onOpenJournal={(next) => {
              setFilter(next);
              setView("journal");
            }}
          />
        )
      ) : (
        journal
      )}
    </div>
  );
}

function Skeletons() {
  return (
    <div className="grid gap-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-16 flex-1 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

function ActivityRow({ activity: a, last, context }: { activity: Activity; last: boolean; context?: "receivable" }) {
  const { t } = useTranslation("documents");
  const f = useFormatters();
  const { icon: Icon, tone } = KIND_STYLE[a.kind];
  return (
    <li className="relative flex gap-3 pb-4">
      {/* Trait vertical qui relie les pastilles. */}
      {!last && <span aria-hidden className="bg-border absolute top-9 bottom-0 left-4 w-px" />}
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", TONE_CLASS[tone])}>
        <Icon className="size-4" />
      </span>
      <div className="grid min-w-0 flex-1 gap-1 rounded-lg border px-3 py-2.5">
        <p className="text-sm font-medium">{title(a, t, f, context)}</p>
        <Details activity={a} />
        <p className="text-muted-foreground text-xs">
          {a.byName ?? t("activity.automatic")} · {f.time(a.at)}
        </p>
      </div>
    </li>
  );
}

type T = ReturnType<typeof useTranslation<"documents">>["t"];
type F = ReturnType<typeof useFormatters>;

function title(a: Activity, t: T, f: F, context?: "receivable"): string {
  switch (a.kind) {
    case "split":
      return t("activity.kinds.split", { from: a.from });
    case "qualified":
      return t("activity.kinds.qualified", { type: f.fieldValue("type", a.type) });
    case "updated":
      return t("activity.kinds.updated", { count: a.changes.length });
    case "paid":
      return t("activity.kinds.paid", { date: f.day(a.date), context });
    case "restored":
      return t("activity.kinds.restored", { location: a.location });
    default:
      return t(`activity.kinds.${a.kind}`);
  }
}

function Details({ activity: a }: { activity: Activity }) {
  const { t } = useTranslation(["documents", "banque"]);
  const f = useFormatters();
  const line = (text: string) => <p className="text-muted-foreground text-xs break-words">{text}</p>;
  switch (a.kind) {
    case "updated":
      return <Changes changes={a.changes} />;
    case "paid":
      if (a.amount === undefined) return null;
      if (a.via === "bridge") return line(t("activity.paidBridge", { amount: f.amount(a.amount) }));
      return a.means
        ? line(t("activity.paidVia", { amount: f.amount(a.amount), means: t(`banque:means.${a.means}`) }))
        : line(f.amount(a.amount));
    case "renamed":
      return line(t("activity.fromTo", { from: a.from, to: a.to }));
    case "moved": {
      const path = (p: string[]) => (p.length ? p.join(" / ") : t("activity.root"));
      return line(t("activity.fromTo", { from: path(a.from), to: path(a.to) }));
    }
    case "emailed":
      return (
        <>
          {line(t("activity.emailedTo", { to: a.to.join(", ") }))}
          {line(t("activity.emailedSubject", { subject: a.subject }))}
          {line(t(`activity.attachment_${a.attachment}`))}
        </>
      );
    default:
      return null;
  }
}

function Changes({ changes }: { changes: FieldChange[] }) {
  const { t } = useTranslation("documents");
  const f = useFormatters();
  const [all, setAll] = useState(false);
  const shown = all ? changes : changes.slice(0, CHANGES_SHOWN);
  const more = changes.length - CHANGES_SHOWN;
  return (
    <ul className="grid gap-0.5">
      {shown.map((c) => (
        <li key={c.field} className="text-muted-foreground text-xs break-words">
          {t("activity.change", {
            field: t(`fields.${c.field}`),
            from: f.fieldValue(c.field, c.from),
            to: f.fieldValue(c.field, c.to),
          })}
        </li>
      ))}
      {more > 0 && (
        <li>
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            className="text-primary text-xs font-medium underline-offset-4 hover:underline"
          >
            {all ? t("activity.showLess") : t("activity.showMore", { count: more })}
          </button>
        </li>
      )}
    </ul>
  );
}
