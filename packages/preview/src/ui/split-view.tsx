"use client";

import { ChevronLeft, ChevronRight, Loader2, Merge, RotateCcw, RotateCw, Scissors, Trash2, X } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type * as React from "react";
import { flushSync } from "react-dom";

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
import { DialogTitle } from "@casier/ui/components/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@casier/ui/components/tooltip";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";
import type { PdfPages, RenderedPage } from "../application/use-pdf-pages";
import {
  chunk,
  cutBefore,
  initialPlan,
  isUnchanged,
  joinWithNext,
  movePage,
  type PagePos,
  partName,
  planPageCount,
  removePage,
  rotate,
  type SplitPlan,
} from "../domain/split";
import type {} from "../i18n/messages";

import { HeaderButton, ToolbarTextButton } from "./preview-viewer";

/** Largeur des miniatures (px). */
const THUMB_WIDTH = 160;

/**
 * Écran de découpe d'un PDF, à la place du viewer (`takeover` de PreviewViewer, docs/adr/0008) : les pages en
 * miniatures, regroupées en documents. Couper entre deux pages, rattacher deux documents, glisser une page ailleurs (ou
 * vers un nouveau document), la tourner, la retirer. Un clic sur une page l'affiche en grand dans un panneau flottant,
 * à droite. « Valider » confirme, puis remet le plan à `onValidate` : l'enregistrement revient à l'écran appelant.
 */
export function SplitView({
  name,
  pdf,
  pending = false,
  notice,
  onValidate,
  onExit,
  onDirtyChange,
}: {
  /** Nom du PDF : titre, et nom des documents créés (« nom - partie N.pdf »). */
  name: string;
  pdf: PdfPages;
  /** Enregistrement en cours : « Valider » est désactivé. */
  pending?: boolean;
  /** Conséquences, dans la confirmation (« l'original va à la corbeille… »). */
  notice?: string;
  onValidate: (plan: SplitPlan) => void;
  /** Retour au viewer (le viewer demande confirmation s'il y a des changements). */
  onExit: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { t } = useTranslation(["preview", "common"]);
  const [plan, setPlan] = useState<SplitPlan>(() => initialPlan(pdf.pageCount));
  const [drag, setDrag] = useState<PagePos | null>(null);
  const [dropAt, setDropAt] = useState<PagePos | null>(null);
  // Page affichée dans le panneau d'aperçu (numéro de page d'origine : elle reste suivie quand on la déplace).
  const [selected, setSelected] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false);

  const unchanged = isUnchanged(plan, pdf.pageCount);
  useEffect(() => {
    onDirtyChange(!unchanged);
  }, [unchanged, onDirtyChange]);

  const base = name.replace(/\.pdf$/i, "");
  const last = (g: number) => plan[g]!.length - 1;

  const move = (from: PagePos, dir: -1 | 1) => {
    const { group, index } = from;
    if (dir < 0) {
      if (index > 0) setPlan(movePage(plan, from, { group, index: index - 1 }));
      else if (group > 0) setPlan(movePage(plan, from, { group: group - 1, index: plan[group - 1]!.length }));
    } else if (index < last(group)) setPlan(movePage(plan, from, { group, index: index + 2 }));
    else if (group < plan.length - 1) setPlan(movePage(plan, from, { group: group + 1, index: 0 }));
  };

  const drop = () => {
    if (drag && dropAt) setPlan(movePage(plan, drag, dropAt));
    setDrag(null);
    setDropAt(null);
  };

  /** Place d'insertion selon la moitié de la page survolée. */
  const overPage = (e: React.DragEvent, pos: PagePos) => {
    if (!drag) return;
    e.preventDefault();
    e.stopPropagation();
    const box = e.currentTarget.getBoundingClientRect();
    const index = e.clientX < box.left + box.width / 2 ? pos.index : pos.index + 1;
    if (dropAt?.group !== pos.group || dropAt.index !== index) setDropAt({ group: pos.group, index });
  };

  const pages = planPageCount(plan);
  const summary = t("split.summary", {
    pages: t("split.pages", { count: pages }),
    documents: t("split.documents", { count: plan.length }),
  });

  const selectedPos = selected === null ? null : findPage(plan, selected);
  const pagesRoot = useRef<HTMLOListElement>(null);
  useFlip(pagesRoot, [plan, selected !== null]);
  // Page retirée du plan : le panneau se ferme.
  useEffect(() => {
    if (selected !== null && !findPage(plan, selected)) setSelected(null);
  }, [plan, selected]);

  return (
    <>
      <header className="bg-viewer text-viewer-foreground flex h-14 shrink-0 items-center gap-3 px-3 sm:h-16 sm:px-5">
        <Scissors className="size-5 shrink-0 opacity-80" />
        <div className="min-w-0 flex-1">
          <DialogTitle className="truncate text-base font-semibold text-inherit sm:text-lg">
            {t("split.title")}
          </DialogTitle>
          <p className="truncate text-xs text-white/60">{name}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          disabled={unchanged}
          onClick={() => setPlan(initialPlan(pdf.pageCount))}
          className="text-inherit hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <RotateCcw /> <span className="hidden sm:inline">{t("common:actions.reset")}</span>
        </Button>
        <HeaderButton label={t("split.exit")} onClick={onExit}>
          <X />
        </HeaderButton>
      </header>

      <div className="relative flex min-h-0 flex-1 bg-zinc-800 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:18px_18px]">
        <div
          className="min-h-0 min-w-0 flex-1 overflow-auto"
          onDragOver={(e) => drag && e.preventDefault()}
          onDrop={drop}
        >
          <ol ref={pagesRoot} className="flex flex-wrap items-stretch gap-y-4 p-4 sm:p-6">
            {plan.map((group, g) => (
              <li key={`${g}-${group[0]!.page}`} className="flex items-stretch">
                <section
                  aria-label={t("split.document", { index: g + 1 })}
                  className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 backdrop-blur-[2px]"
                  onDragOver={(e) => {
                    // Survol du bloc hors des pages : à la fin du document.
                    if (!drag) return;
                    e.preventDefault();
                    if (dropAt?.group !== g || dropAt.index !== group.length)
                      setDropAt({ group: g, index: group.length });
                  }}
                >
                  <div className="mb-3 flex items-baseline gap-2 text-sm">
                    <span className="font-medium text-white">{t("split.document", { index: g + 1 })}</span>
                    <span className="text-white/50">{t("split.pages", { count: group.length })}</span>
                    <span className="min-w-0 truncate text-xs text-white/40">{partName(base, g, plan.length)}.pdf</span>
                  </div>
                  <div className="flex flex-wrap items-stretch gap-y-4">
                    {group.map((p, i) => {
                      const pos = { group: g, index: i };
                      return (
                        <div key={p.page} className="flex items-stretch">
                          {i > 0 && (
                            <CutGap
                              label={t("split.cutBefore", { page: p.page + 1 })}
                              onCut={() => setPlan(cutBefore(plan, g, i))}
                            />
                          )}
                          <PageCard
                            pdf={pdf}
                            page={p.page}
                            rotation={p.rotation}
                            width={THUMB_WIDTH}
                            selected={selected === p.page}
                            dragging={drag?.group === g && drag.index === i}
                            dropBefore={dropAt?.group === g && dropAt.index === i}
                            dropAfter={dropAt?.group === g && dropAt.index === group.length && i === group.length - 1}
                            canMoveLeft={g > 0 || i > 0}
                            canMoveRight={g < plan.length - 1 || i < group.length - 1}
                            canRemove={planPageCount(plan) > 1}
                            onDragStart={() => setDrag(pos)}
                            onDragEnd={() => {
                              setDrag(null);
                              setDropAt(null);
                            }}
                            onDragOver={(e) => overPage(e, pos)}
                            onRotate={() => setPlan(rotate(plan, pos))}
                            onSelect={() => setSelected(selected === p.page ? null : p.page)}
                            onRemove={() => setPlan(removePage(plan, pos))}
                            onMove={(dir) => move(pos, dir)}
                          />
                        </div>
                      );
                    })}
                  </div>
                </section>
                {g < plan.length - 1 && (
                  <div className="flex w-12 shrink-0 items-center justify-center">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <button
                            type="button"
                            aria-label={t("split.join", { first: g + 1, second: g + 2 })}
                            onClick={() => setPlan(joinWithNext(plan, g))}
                            className="grid size-8 place-items-center rounded-full text-white/50 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                          />
                        }
                      >
                        <Merge className="size-4 rotate-90" />
                      </TooltipTrigger>
                      <TooltipContent>{t("split.joinTip")}</TooltipContent>
                    </Tooltip>
                  </div>
                )}
              </li>
            ))}
            {drag && (
              <li
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (dropAt?.group !== plan.length) setDropAt({ group: plan.length, index: 0 });
                }}
                className={cn(
                  "ml-12 grid min-h-32 w-56 place-items-center rounded-2xl border-2 border-dashed p-4 text-center text-sm transition-colors",
                  {
                    "border-primary bg-primary/10 text-white": dropAt?.group === plan.length,
                    "border-white/15 text-white/50": dropAt?.group !== plan.length,
                  },
                )}
              >
                {t("split.dropNew")}
              </li>
            )}
          </ol>
        </div>
        {selectedPos && (
          <PagePreview
            pdf={pdf}
            plan={plan}
            pos={selectedPos}
            canRemove={planPageCount(plan) > 1}
            onSelect={setSelected}
            onClose={() => setSelected(null)}
            onRotate={() => setPlan(rotate(plan, selectedPos))}
            onRemove={() => setPlan(removePage(plan, selectedPos))}
          />
        )}
      </div>

      <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 bg-zinc-900 px-3 py-3 text-white sm:px-5">
        <p aria-live="polite" className="text-sm text-white/80 tabular-nums">
          {summary}
        </p>
        <div className="flex gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPlan(chunk(plan, 1))}
            className="text-white/80 ring-1 ring-white/15 hover:bg-white/10 hover:text-white"
          >
            <Scissors /> {t("split.onePerDocument")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPlan(chunk(plan, 2))}
            className="text-white/80 ring-1 ring-white/15 hover:bg-white/10 hover:text-white"
          >
            <Scissors /> {t("split.everyTwo")}
          </Button>
        </div>
        <div className="ml-auto flex gap-2">
          <Button
            variant="ghost"
            onClick={onExit}
            className="text-white/80 ring-1 ring-white/15 hover:bg-white/10 hover:text-white"
          >
            {t("common:actions.cancel")}
          </Button>
          <Button disabled={unchanged || pending} onClick={() => setConfirm(true)}>
            {pending ? t("split.pending") : t("common:actions.validate")}
          </Button>
        </div>
      </footer>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {plan.length > 1 ? t("split.confirmMany", { count: plan.length }) : t("split.confirmOne")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {summary}.{notice && ` ${notice}`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common:actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => onValidate(plan)}>{t("common:actions.validate")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Position d'une page d'origine dans le plan, ou null si elle a été retirée. */
function findPage(plan: SplitPlan, page: number): PagePos | null {
  for (let group = 0; group < plan.length; group++) {
    const index = plan[group]!.findIndex((p) => p.page === page);
    if (index >= 0) return { group, index };
  }
  return null;
}

/**
 * Aperçu d'une page, dans un bloc flottant à droite (comme l'aperçu d'une image dans un moteur de recherche) : la
 * page en grand, sa place dans la découpe, page précédente / suivante, tourner, retirer.
 */
function PagePreview({
  pdf,
  plan,
  pos,
  canRemove,
  onSelect,
  onClose,
  onRotate,
  onRemove,
}: {
  pdf: PdfPages;
  plan: SplitPlan;
  pos: PagePos;
  canRemove: boolean;
  onSelect: (page: number) => void;
  onClose: () => void;
  onRotate: () => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation("preview");
  const current = plan[pos.group]![pos.index]!;
  const order = plan.flat();
  const at = order.findIndex((p) => p.page === current.page);
  const prev = order[at - 1];
  const next = order[at + 1];

  // Cadre disponible pour la page : suit la taille du panneau.
  const frame = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      setBox({ width: Math.floor(width), height: Math.floor(height) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <aside
      aria-label={t("split.previewOf", { page: current.page + 1 })}
      className="animate-in fade-in-0 slide-in-from-right-6 absolute inset-3 z-20 flex flex-col md:static md:inset-auto md:my-4 md:mr-4 md:w-[min(440px,40%)] md:shrink-0 overflow-hidden rounded-2xl bg-zinc-900 text-white md:bg-zinc-900/95 shadow-2xl ring-1 shadow-black/40 ring-white/10 [animation-duration:200ms] md:flex"
    >
      <div className="flex items-start gap-2 border-b border-white/10 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium">
            {t("split.page", { page: current.page + 1 })}
            {current.rotation ? (
              <span className="text-white/50"> · {t("split.rotated", { degrees: current.rotation })}</span>
            ) : null}
          </p>
          <p className="text-xs text-white/50">
            {t("split.where", { group: pos.group + 1, index: pos.index + 1, total: plan[pos.group]!.length })}
          </p>
        </div>
        <button
          type="button"
          aria-label={t("split.closePreview")}
          onClick={onClose}
          className="grid size-8 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <X className="size-4" />
        </button>
      </div>
      <div ref={frame} className="grid min-h-0 flex-1 place-items-center p-5">
        {box && box.width > 0 && box.height > 0 && (
          <PageThumb pdf={pdf} page={current.page} rotation={current.rotation} width={box.width} height={box.height} />
        )}
      </div>
      <div className="flex items-center gap-1 border-t border-white/10 px-3 py-2">
        <PageAction label={t("split.previous")} onClick={() => prev && onSelect(prev.page)} disabled={!prev}>
          <ChevronLeft />
        </PageAction>
        <span className="w-14 text-center text-xs text-white/60 tabular-nums">
          {at + 1} / {order.length}
        </span>
        <PageAction label={t("split.next")} onClick={() => next && onSelect(next.page)} disabled={!next}>
          <ChevronRight />
        </PageAction>
        <div className="flex-1" />
        <PageAction label={t("split.rotate")} onClick={onRotate}>
          <RotateCw />
        </PageAction>
        {canRemove && (
          <PageAction label={t("split.remove")} onClick={onRemove} danger>
            <Trash2 />
          </PageAction>
        )}
      </div>
    </aside>
  );
}

/* ---------- pages ---------- */

/** Espace entre deux pages d'un document : trait pointillé et ciseaux pour couper. */
function CutGap({ label, onCut }: { label: string; onCut: () => void }) {
  const { t } = useTranslation("preview");
  return (
    <div className="group/cut relative flex w-10 shrink-0 items-center justify-center pb-6">
      <div className="absolute top-2 bottom-8 border-l border-dashed border-white/20 transition-colors group-hover/cut:border-white/50" />
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              aria-label={label}
              onClick={onCut}
              className="focus-visible:ring-ring/50 relative z-[1] grid size-8 place-items-center rounded-full bg-zinc-700 text-white/70 ring-1 ring-white/15 transition hover:scale-110 hover:bg-white hover:text-zinc-900 focus-visible:ring-3 focus-visible:outline-none"
            />
          }
        >
          <Scissors className="size-4 -rotate-90" />
        </TooltipTrigger>
        <TooltipContent>{t("split.cutHere")}</TooltipContent>
      </Tooltip>
    </div>
  );
}

function PageCard({
  pdf,
  page,
  rotation,
  width,
  dragging,
  dropBefore,
  dropAfter,
  canMoveLeft,
  canMoveRight,
  canRemove,
  onDragStart,
  onDragEnd,
  onDragOver,
  onRotate,
  selected,
  onSelect,
  onRemove,
  onMove,
}: {
  pdf: PdfPages;
  page: number;
  rotation: number;
  width: number;
  dragging: boolean;
  dropBefore: boolean;
  dropAfter: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  canRemove: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  onRotate: () => void;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const { t } = useTranslation("preview");
  return (
    <div
      draggable
      data-flip={page}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(page + 1));
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      style={{ width }}
      className={cn(
        "group/page relative grid cursor-grab content-start gap-2 active:cursor-grabbing",
        dragging && "opacity-40",
      )}
    >
      {/* Repère d'insertion pendant un glisser-déposer. */}
      {(dropBefore || dropAfter) && (
        <span
          className={cn("bg-primary absolute inset-y-0 z-10 w-1 rounded-full", {
            "-left-[1.375rem]": dropBefore,
            "-right-[1.375rem]": !dropBefore,
          })}
        />
      )}
      <div style={{ height: Math.round(width * 1.414) }} className="relative grid place-items-center">
        <button
          type="button"
          aria-label={t("split.show", { page: page + 1 })}
          aria-pressed={selected}
          onClick={onSelect}
          className={cn(
            "rounded-sm transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-white",
            selected && "ring-primary ring-offset-2 ring-offset-zinc-800 ring-2",
          )}
        >
          <PageThumb pdf={pdf} page={page} rotation={rotation} width={width} />
        </button>
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 transition-opacity group-focus-within/page:opacity-100 group-hover/page:opacity-100">
          <PageAction label={t("split.rotate")} onClick={onRotate}>
            <RotateCw />
          </PageAction>
          {canRemove && (
            <PageAction label={t("split.remove")} onClick={onRemove} danger>
              <Trash2 />
            </PageAction>
          )}
        </div>
        <div className="absolute bottom-2 flex gap-1 opacity-0 transition-opacity group-focus-within/page:opacity-100 group-hover/page:opacity-100">
          {canMoveLeft && (
            <PageAction label={t("split.moveBefore")} onClick={() => onMove(-1)}>
              <ChevronLeft />
            </PageAction>
          )}
          {canMoveRight && (
            <PageAction label={t("split.moveAfter")} onClick={() => onMove(1)}>
              <ChevronRight />
            </PageAction>
          )}
        </div>
      </div>
      <p className="text-center text-xs text-white/60 tabular-nums">
        {t("split.page", { page: page + 1 })}
        {rotation ? ` · ${t("split.degrees", { degrees: rotation })}` : ""}
      </p>
    </div>
  );
}

function PageAction({
  label,
  onClick,
  danger,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            onClick={onClick}
            disabled={disabled}
            className={cn(
              "grid size-8 place-items-center rounded-full bg-zinc-900/85 text-white shadow-md ring-1 ring-white/10 backdrop-blur transition hover:bg-zinc-900 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none [&_svg]:size-4",
              danger && "hover:bg-destructive",
              disabled && "pointer-events-none opacity-30",
            )}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ROTATE_MS = 260;

/**
 * Page dessinée par pdf.js, sans clignotement :
 * - premier affichage : squelette en forme de page, puis fondu ;
 * - nouveau rendu (rotation, autre page, autre taille) : l'image actuelle reste affichée et la nouvelle la remplace
 *   d'un coup quand elle est prête (rendu hors écran) ; une rotation fait tourner l'image actuelle en attendant ;
 * - rendu déjà en cache (page recréée après une coupe…) : affichage immédiat ;
 * - indicateur de chargement seulement si le rendu dépasse 200 ms.
 */
function PageThumb({
  pdf,
  page,
  rotation,
  width,
  height = Math.round(width * 1.414),
}: {
  pdf: PdfPages;
  page: number;
  rotation: number;
  width: number;
  /** Hauteur du cadre (par défaut celle d'une page A4 de cette largeur). */
  height?: number;
}) {
  const { t } = useTranslation("preview");
  const canvas = useRef<HTMLCanvasElement>(null);
  // Ce que le canvas montre réellement (page, rotation, taille d'affichage).
  const shown = useRef<{ page: number; rotation: number; width: number; height: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [turn, setTurn] = useState<{ deg: number; scale: number } | null>(null);

  useLayoutEffect(() => {
    const box = { width, height };
    const paint = (r: RenderedPage, sync = false) => {
      const el = canvas.current;
      if (!el) return;
      // Taille et image changées dans la même tâche : le canvas n'est jamais affiché vide.
      el.width = r.bitmap.width;
      el.height = r.bitmap.height;
      el.getContext("2d")?.drawImage(r.bitmap, 0, 0);
      el.style.width = `${r.width}px`;
      el.style.height = `${r.height}px`;
      shown.current = { page, rotation, width: r.width, height: r.height };
      const settle = () => {
        setTurn(null);
        setReady(true);
      };
      // Hors d'un effet, la rotation CSS doit tomber dans la même tâche que la nouvelle image : sinon une image est
      // affichée avec la nouvelle orientation ET la rotation de l'animation (tournée deux fois, rétrécie).
      if (sync) flushSync(settle);
      else settle();
    };

    // Même page tournée : l'image actuelle tourne (et se remet à l'échelle) avant d'être remplacée, que la nouvelle
    // orientation soit déjà en cache ou non, pour que toutes les rotations se ressemblent.
    const before = shown.current;
    const turning = !!before && before.page === page && before.rotation !== rotation && !prefersReducedMotion();
    const hit = pdf.cached(page, box, rotation);
    if (hit && !turning) {
      paint(hit);
      return;
    }

    let wait: Promise<void> = Promise.resolve();
    if (turning) {
      const delta = (rotation - before.rotation + 360) % 360;
      const deg = delta === 270 ? -90 : delta;
      const scale = deg % 180 ? Math.min(width / before.height, height / before.width) : 1;
      setTurn({ deg, scale });
      wait = new Promise((resolve) => window.setTimeout(resolve, ROTATE_MS));
    }

    let alive = true;
    const job = hit ? { done: Promise.resolve(hit), cancel: () => {} } : pdf.render(page, box, rotation);
    const spinner = window.setTimeout(() => alive && setBusy(true), 200);
    Promise.all([job.done, wait])
      .then(([rendered]) => alive && paint(rendered, true))
      .catch(() => {})
      .finally(() => {
        window.clearTimeout(spinner);
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
      window.clearTimeout(spinner);
      job.cancel();
    };
  }, [pdf, page, rotation, width, height]);

  // Squelette : une page A4 qui tient dans le cadre.
  const skeleton = useMemo(() => {
    const w = Math.min(width, height / 1.414);
    return { width: Math.round(w), height: Math.round(w * 1.414) };
  }, [width, height]);

  return (
    <span className="relative grid place-items-center">
      {!ready && (
        <span
          style={skeleton}
          aria-hidden
          className="grid animate-pulse content-start gap-[6%] rounded-sm bg-white/[0.08] p-[10%] ring-1 ring-white/10"
        >
          <span className="h-[5%] w-1/2 rounded-full bg-white/10" />
          {[90, 80, 86, 60, 84, 72].map((w, k) => (
            <span key={k} style={{ width: `${w}%` }} className="h-[2.5%] rounded-full bg-white/[0.07]" />
          ))}
        </span>
      )}
      <canvas
        ref={canvas}
        aria-label={t("split.previewOf", { page: page + 1 })}
        role="img"
        style={turn ? { transform: `rotate(${turn.deg}deg) scale(${turn.scale})` } : undefined}
        className={cn(
          "rounded-sm bg-white shadow-lg shadow-black/40",
          { "animate-in fade-in-0 [animation-duration:200ms]": ready, "absolute opacity-0": !ready },
          turn && "transition-transform duration-[260ms] ease-out",
          busy && !turn && "opacity-60 transition-opacity",
        )}
      />
      {busy && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center">
          <Loader2 className="size-5 animate-spin text-zinc-500" aria-label={t("split.loadingPage")} />
        </span>
      )}
    </span>
  );
}

/**
 * Animation « FLIP » des pages : quand la découpe change (coupe, déplacement, rattachement, panneau d'aperçu), chaque
 * page glisse de son ancienne place vers la nouvelle au lieu de sauter. Les pages sont repérées par `data-flip`.
 */
function useFlip(root: React.RefObject<HTMLElement | null>, deps: unknown[]) {
  const rects = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = prefersReducedMotion();
    const next = new Map<string, DOMRect>();
    el.querySelectorAll<HTMLElement>("[data-flip]").forEach((node) => {
      const key = node.dataset.flip!;
      const rect = node.getBoundingClientRect();
      next.set(key, rect);
      const prev = rects.current.get(key);
      if (!prev || reduce) return;
      const dx = prev.left - rect.left;
      const dy = prev.top - rect.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
        duration: 280,
        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      });
    });
    rects.current = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Bouton « Découper » de la barre d'outils du viewer (`toolbarActions`). */
export function SplitButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation("preview");
  return (
    <ToolbarTextButton onClick={onClick}>
      <Scissors /> <span className="hidden sm:inline">{t("viewer.split")}</span>
    </ToolbarTextButton>
  );
}
