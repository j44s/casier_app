"use client";

import {
  ArrowRight,
  BadgeCheck,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  ClipboardCheck,
  ClipboardList,
  Clock,
  FileText,
  Mail,
  Send,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { today } from "@casier/core/dates";
import { foldText } from "@casier/core/text";

import { EmptyState, SearchField } from "@casier/ui/components/data-table";
import { StatusBadge, type StatusTone } from "@casier/ui/custom/status-badge";
import { SheetSection, useFormatDay } from "./shared";
import { Button } from "@casier/ui/components/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@casier/ui/components/sheet";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import {
  canApprove,
  type Collection,
  missing,
  type PieceKind,
  type PieceStatus,
  piecesDone,
  toReview,
} from "../domain/openings";
import { cn } from "@casier/ui/lib/utils";

/** Couleur et icône de l'état d'une pièce (libellé traduit : `pieceStatus.<état>`). */
const PIECE_STATUS: Record<PieceStatus, { tone: StatusTone; icon: typeof CircleCheck }> = {
  validee: { tone: "success", icon: CircleCheck },
  "a-valider": { tone: "warning", icon: Clock },
  manquante: { tone: "neutral", icon: CircleDashed },
  refusee: { tone: "danger", icon: CircleAlert },
};

export function CollectionsPanel({
  collections,
  onChange,
}: {
  collections: Collection[];
  onChange: (c: Collection[]) => void;
}) {
  const { t } = useTranslation(["suivi-ouvertures", "common"]);
  const formatDay = useFormatDay();
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const q = foldText(query.trim());
  const match = (c: Collection) => !q || foldText(`${c.company} ${c.contact}`).includes(q);
  // À traiter en premier : pièces à valider, puis dossiers les plus anciens sans nouvelles.
  const pending = collections
    .filter((c) => !c.approved && match(c))
    .sort((a, b) => toReview(b) - toReview(a) || a.updatedAt.localeCompare(b.updatedAt));
  const approved = collections
    .filter((c) => c.approved && match(c))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const current = collections.find((c) => c.id === openId) ?? null;
  const update = (c: Collection) => onChange(collections.map((x) => (x.id === c.id ? c : x)));
  const open = (c: Collection) => {
    setOpenId(c.id);
    setSheetOpen(true);
  };

  return (
    <div className="grid content-start gap-6">
      <div className="bg-background/90 sticky top-26 z-[5] flex flex-wrap items-center justify-between gap-3 border-b py-3 backdrop-blur">
        <SearchField value={query} onChange={setQuery} placeholder={t("collections.search")} />
        <p className="text-muted-foreground text-sm tabular-nums">
          {t("collections.summary", { pending: pending.length, count: approved.length })}
        </p>
      </div>

      <section className="grid gap-3" aria-labelledby="collections-pending">
        <h2 id="collections-pending" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <ClipboardList className="text-muted-foreground size-5" /> {t("collections.pendingTitle")}
        </h2>
        {pending.length ? (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {pending.map((c) => {
              const done = piecesDone(c);
              const review = toReview(c);
              const miss = missing(c);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => open(c)}
                    className="bg-card hover:border-foreground/25 focus-visible:ring-ring/50 group grid h-full w-full gap-4 rounded-xl border p-4 text-left transition-colors outline-none focus-visible:ring-[3px]"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="grid min-w-0 gap-0.5">
                        <span className="truncate font-semibold">{c.company}</span>
                        <span className="text-muted-foreground truncate text-xs">{c.contact}</span>
                      </span>
                      <ArrowRight className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </span>
                    <span className="grid gap-1.5">
                      <span className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{t("collections.piecesValidated")}</span>
                        <span className="font-medium tabular-nums">
                          {done}/{c.pieces.length}
                        </span>
                      </span>
                      <span className="bg-muted flex h-1.5 gap-0.5 overflow-hidden rounded-full">
                        {c.pieces.map((p) => (
                          <span
                            key={p.kind}
                            className={cn(
                              "h-full flex-1",
                              p.status === "validee" && "bg-emerald-500",
                              p.status === "a-valider" && "bg-amber-500",
                              p.status === "refusee" && "bg-destructive",
                            )}
                          />
                        ))}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-2">
                      {review > 0 && (
                        <StatusBadge dot tone={PIECE_STATUS["a-valider"].tone}>
                          {t("collections.toReview", { total: review })}
                        </StatusBadge>
                      )}
                      {miss > 0 && (
                        <StatusBadge dot tone={PIECE_STATUS.manquante.tone}>
                          {t("collections.missing", { count: miss })}
                        </StatusBadge>
                      )}
                      {canApprove(c) && (
                        <StatusBadge dot tone={PIECE_STATUS.validee.tone}>
                          {t("collections.readyToApprove")}
                        </StatusBadge>
                      )}
                      <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                        {t("collections.updatedOn", { date: formatDay(c.updatedAt) })}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title={q ? t("collections.emptyPendingSearch") : t("collections.emptyPending")} />
        )}
      </section>

      <section className="grid gap-3" aria-labelledby="collections-approved">
        <h2 id="collections-approved" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <ClipboardCheck className="text-muted-foreground size-5" /> {t("collections.approvedTitle")}
        </h2>
        {approved.length ? (
          <ul className="bg-card divide-y overflow-hidden rounded-xl border">
            {approved.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => open(c)}
                  className="hover:bg-muted/50 focus-visible:bg-muted/50 flex w-full items-center gap-3 px-4 py-3 text-left outline-none"
                >
                  <BadgeCheck className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate font-medium">{c.company}</span>
                    <span className="text-muted-foreground truncate text-xs">{c.contact}</span>
                  </span>
                  <span className="text-muted-foreground text-sm tabular-nums">
                    {t("collections.approvedOn", { date: formatDay(c.updatedAt) })}
                  </span>
                  <ArrowRight className="text-muted-foreground size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={q ? t("collections.emptyApprovedSearch") : t("collections.emptyApproved")} />
        )}
      </section>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
          {current && (
            <CollectionDetail collection={current} onChange={update} onApproved={() => setSheetOpen(false)} />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function CollectionDetail({
  collection: c,
  onChange,
  onApproved,
}: {
  collection: Collection;
  onChange: (c: Collection) => void;
  onApproved: () => void;
}) {
  const { t } = useTranslation(["suivi-ouvertures", "common"]);
  const formatDay = useFormatDay();
  const done = piecesDone(c);
  const miss = missing(c);
  const setPiece = (kind: PieceKind, status: PieceStatus) =>
    onChange({
      ...c,
      updatedAt: today(),
      pieces: c.pieces.map((p) => (p.kind === kind ? { ...p, status, updatedAt: today() } : p)),
    });

  return (
    <div className="flex h-full flex-col">
      <SheetHeader className="gap-3 border-b px-6 py-5 pr-12">
        <div>
          {c.approved ? (
            <StatusBadge dot tone={PIECE_STATUS.validee.tone}>
              {t("collections.approvedOn", { date: formatDay(c.updatedAt) })}
            </StatusBadge>
          ) : (
            <StatusBadge dot tone={PIECE_STATUS["a-valider"].tone}>
              {t("collection.inProgress")}
            </StatusBadge>
          )}
        </div>
        <SheetTitle className="text-xl font-semibold">{c.company}</SheetTitle>
        <SheetDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{c.contact}</span>
          <span className="flex items-center gap-1">
            <Mail className="size-3.5" /> {c.email}
          </span>
        </SheetDescription>
      </SheetHeader>

      <div className="grid flex-1 content-start gap-8 overflow-y-auto px-6 py-6">
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: t("collection.kpi.validated"), value: done, tone: "text-emerald-600 dark:text-emerald-400" },
            {
              label: t("collection.kpi.toReview"),
              value: c.pieces.filter((p) => p.status === "a-valider").length,
              tone: "text-amber-600",
            },
            { label: t("collection.kpi.missing"), value: miss, tone: "text-muted-foreground" },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border p-3">
              <p className={cn("text-2xl font-semibold tabular-nums", k.tone)}>{k.value}</p>
              <p className="text-muted-foreground text-xs">{k.label}</p>
            </div>
          ))}
        </div>

        <SheetSection title={t("collection.requested", { total: c.pieces.length })}>
          <ul className="grid gap-2">
            {c.pieces.map((p) => {
              const s = PIECE_STATUS[p.status];
              const label = t(`pieces.${p.kind}`);
              return (
                <li key={p.kind} className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
                  <span className="bg-muted grid size-9 shrink-0 place-items-center rounded-lg">
                    <FileText className="text-muted-foreground size-4" />
                  </span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="truncate text-sm font-medium">{label}</span>
                    <span className="text-muted-foreground text-xs">
                      {p.updatedAt
                        ? t("collection.pieceUpdatedOn", { date: formatDay(p.updatedAt) })
                        : t("collection.notUploaded")}
                    </span>
                  </span>
                  {p.status === "a-valider" && !c.approved ? (
                    <span className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPiece(p.kind, "refusee");
                          toast(t("collection.refused"), {
                            description: t("collection.refusedHint", { piece: label }),
                          });
                        }}
                      >
                        <X /> {t("collection.refuse")}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setPiece(p.kind, "validee");
                          toast.success(t("collection.validated"), { description: label });
                        }}
                      >
                        {t("common:actions.validate")}
                      </Button>
                    </span>
                  ) : (
                    <StatusBadge dot tone={s.tone}>
                      {t(`pieceStatus.${p.status}`)}
                    </StatusBadge>
                  )}
                </li>
              );
            })}
          </ul>
        </SheetSection>

        <SheetSection title={t("collection.timeline")}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">{t("collection.opened")}</dt>
            <dd className="text-right tabular-nums">{formatDay(c.startedAt)}</dd>
            <dt className="text-muted-foreground">{t("collection.lastUpdate")}</dt>
            <dd className="text-right tabular-nums">{formatDay(c.updatedAt)}</dd>
          </dl>
        </SheetSection>
      </div>

      {!c.approved && (
        <SheetFooter className="flex-row flex-wrap items-center justify-between gap-2 border-t px-6 py-4">
          <Button
            variant="outline"
            disabled={miss === 0}
            onClick={() =>
              toast.success(t("remindSent"), {
                description: t("collection.remindHint", { contact: c.contact, count: miss }),
              })
            }
          >
            <Send /> {miss ? t("collection.remind", { count: miss }) : t("collection.noMissing")}
          </Button>
          <Button
            disabled={!canApprove(c)}
            title={canApprove(c) ? undefined : t("collection.allValidatedRequired")}
            onClick={() => {
              onChange({ ...c, approved: true, updatedAt: today() });
              toast.success(t("collection.approved"), { description: c.company });
              onApproved();
            }}
          >
            <BadgeCheck /> {t("collection.approve")}
          </Button>
        </SheetFooter>
      )}
    </div>
  );
}
