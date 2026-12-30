"use client";

import { Check, Trash2 } from "lucide-react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { ActivityFilter } from "../../../domain/activity";
import type { Lifecycle, LifecycleStep } from "../../../domain/lifecycle";
import { useFormatters } from "./use-formatters";

/**
 * Vue « Cycle de vie » de l'onglet Activités : les grandes étapes du document (reçu, classé, à payer, payé,
 * traité…), faites, en cours ou à venir. Le détail de chaque étape est dans le journal (`onOpenJournal`).
 */
export function LifecycleView({
  lifecycle,
  invoice,
  onOpenJournal,
}: {
  lifecycle: Lifecycle;
  /** Facture ou avoir : libellés au féminin (« Reçue », « Classée »…). */
  invoice: boolean;
  onOpenJournal: (filter: Exclude<ActivityFilter, "all">) => void;
}) {
  const { t } = useTranslation("documents");
  const f = useFormatters();
  const { steps, trashed } = lifecycle;
  return (
    <div className="grid gap-4">
      {trashed && (
        <p className="bg-destructive/10 text-destructive flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
          <Trash2 className="size-4 shrink-0" />
          {trashed.byName
            ? t("lifecycle.trashedBy", { date: f.stamp(trashed.at), name: trashed.byName })
            : t("lifecycle.trashed", { date: f.stamp(trashed.at) })}
        </p>
      )}
      <ol aria-label={t("lifecycle.label")} className="grid">
        {steps.map((step, i) => (
          <Step
            key={step.id}
            step={step}
            flow={lifecycle.flow}
            invoice={invoice}
            last={i === steps.length - 1}
            next={steps[i + 1]}
            onOpenJournal={onOpenJournal}
          />
        ))}
      </ol>
    </div>
  );
}

function Step({
  step: s,
  flow,
  invoice,
  last,
  next,
  onOpenJournal,
}: {
  step: LifecycleStep;
  flow: Lifecycle["flow"];
  invoice: boolean;
  last: boolean;
  next?: LifecycleStep;
  onOpenJournal: (filter: Exclude<ActivityFilter, "all">) => void;
}) {
  const { t } = useTranslation(["documents", "banque"]);
  const f = useFormatters();
  const late = s.state === "current" && s.overdue;
  const context =
    s.id === "due" || s.id === "settled"
      ? flow === "receivable"
        ? "receivable"
        : undefined
      : invoice && s.id !== "seen"
        ? "invoice"
        : undefined;
  const lines = details(s, t, f);
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {/* Trait vers l'étape suivante : plein si elle est faite, pointillé sinon. */}
      {!last && (
        <span
          aria-hidden
          className={cn("absolute top-8 bottom-0 left-[15px] border-l-2", {
            "border-emerald-500/60": next?.state === "done",
            "border-border border-dashed": next?.state !== "done",
          })}
        />
      )}
      <span
        className={cn("relative grid size-8 shrink-0 place-items-center rounded-full border-2", {
          "border-emerald-500 bg-emerald-500 text-white": s.state === "done",
          "border-destructive bg-destructive/10": s.state === "current" && late,
          "border-primary bg-primary/10": s.state === "current" && !late,
          "border-border bg-background": s.state === "todo",
        })}
      >
        {s.state === "done" ? (
          <Check className="size-4" strokeWidth={3} />
        ) : s.state === "current" ? (
          <span className={cn("size-2.5 rounded-full", { "bg-destructive": late, "bg-primary": !late })} />
        ) : null}
        <span className="sr-only">{t(`lifecycle.states.${s.state}`)}</span>
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5 pt-1">
        <p
          className={cn(
            "text-sm font-medium",
            s.state === "todo" && "text-muted-foreground",
            late && "text-destructive",
          )}
        >
          {t(`lifecycle.steps.${s.id}`, { context })}
        </p>
        {lines.map((line, i) => (
          <p
            key={i}
            className={cn("text-xs break-words", {
              "text-destructive": line.tone === "danger",
              "text-muted-foreground": line.tone !== "danger",
            })}
          >
            {line.text}
          </p>
        ))}
        {s.journal && s.state !== "todo" && (
          <button
            type="button"
            onClick={() => onOpenJournal(s.journal!)}
            className="text-primary w-fit text-xs font-medium underline-offset-4 hover:underline"
          >
            {t("lifecycle.openJournal")}
          </button>
        )}
      </div>
    </li>
  );
}

type T = ReturnType<typeof useTranslation<["documents", "banque"]>>["t"];
type F = ReturnType<typeof useFormatters>;
type Line = { text: string; tone?: "danger" };

/** Lignes de détail d'une étape : date et auteur, puis ce qui est propre à l'étape. */
function details(s: LifecycleStep, t: T, f: F): Line[] {
  const lines: Line[] = [];
  const when = s.at !== undefined ? f.stamp(s.at) : s.day ? f.day(s.day) : undefined;
  const by = s.byName && t("lifecycle.by", { name: s.byName });
  if (s.state === "done" && (when || by)) lines.push({ text: [when, by].filter(Boolean).join(" · ") });

  switch (s.id) {
    case "received":
      if (s.splitFrom) lines.push({ text: t("lifecycle.splitFrom", { from: s.splitFrom }) });
      break;
    case "classified":
      if (s.type) lines.push({ text: f.fieldValue("type", s.type) });
      break;
    case "due":
      if (s.state === "done") break;
      if (s.dueDate)
        lines.push(
          s.overdue
            ? { text: t("lifecycle.overdue", { date: f.day(s.dueDate) }), tone: "danger" }
            : { text: t("lifecycle.dueOn", { date: f.day(s.dueDate) }) },
        );
      else lines.push({ text: t("lifecycle.noDueDate") });
      if (s.remaining !== undefined) lines.push({ text: t("lifecycle.remaining", { amount: f.amount(s.remaining) }) });
      if (s.paid) lines.push({ text: t("lifecycle.partial", { amount: f.amount(s.paid) }) });
      break;
    case "settled":
      if (s.state !== "done" || s.amount === undefined) break;
      lines.push({
        text:
          s.via === "bridge"
            ? t("activity.paidBridge", { amount: f.amount(s.amount) })
            : s.means
              ? t("activity.paidVia", { amount: f.amount(s.amount), means: t(`banque:means.${s.means}`) })
              : f.amount(s.amount),
      });
      break;
  }
  if (s.state === "current" && s.id !== "due") lines.push({ text: t("lifecycle.waiting") });
  return lines;
}
