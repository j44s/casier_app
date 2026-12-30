"use client";

import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  MoreHorizontal,
  PackagePlus,
  Plus,
  Search,
  TextCursorInput,
  Trash2,
} from "lucide-react";
import type * as React from "react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { useArticles } from "@casier/articles/application/use-articles";
import {
  ARTICLE_KINDS,
  type Article,
  DETAIL_MAX,
  hasIssues,
  UNITS,
  VAT_RATES,
  type VatRate,
  vatPercent,
} from "@casier/articles/domain/article";
import type {} from "@casier/articles/i18n/messages";
import { ArticleSheet } from "@casier/articles/ui/article-sheet";
import { formatCents } from "@casier/core/amount";
import { formatNumber } from "@casier/core/i18n";
import { Button } from "@casier/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { Input } from "@casier/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@casier/ui/components/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Textarea } from "@casier/ui/components/textarea";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { type Line, lineIssues, lineNet, moveLine, newLine } from "../domain/sales-document";
import type {} from "../i18n/messages";
import { DocSection, GHOST_FIELD } from "./editor-parts";
import { foldText } from "@casier/core/text";

/** Colonnes du tableau (bureau) ; sur mobile, chaque ligne s'empile avec ses libellés. */
const COLUMNS =
  "md:grid-cols-[minmax(0,1fr)_4.25rem_6.75rem_7.5rem_4.75rem_5.75rem_6.5rem_2rem] md:gap-x-1.5 md:items-start";

/** Glisser-déposer en cours : ligne tirée, position visée, déplacement vertical et hauteur de la ligne (px). */
type Drag = { from: number; over: number; dy: number; height: number };

/**
 * Lignes de produits et services, éditées directement dans le tableau (champs sans cadre). « Ajouter une ligne »
 * ouvre sur place une recherche dans la base article, avec « Ligne libre » et « Nouvel article ». Les lignes se
 * réordonnent à la poignée (souris, doigt ou flèches du clavier) ou par le menu (« Monter », « Descendre »).
 */
export function LinesBlock({
  lines,
  onChange,
  vatFranchise,
  showErrors,
  readOnly,
}: {
  lines: Line[];
  /** Reçoit une fonction (liste → liste) : l'annulation d'une suppression s'applique à la liste du moment. */
  onChange: (fn: (lines: Line[]) => Line[]) => void;
  vatFranchise: boolean;
  showErrors: boolean;
  readOnly?: boolean;
}) {
  const { t } = useTranslation(["facturier", "articles", "common"]);
  const complete = lines.length > 0 && lines.every((l) => lineIssues(l).length === 0);

  const focusLabel = (id: string) =>
    requestAnimationFrame(() => document.getElementById(`line-${id}-label`)?.focus({ preventScroll: false }));
  const append = (line: Line) => {
    onChange((ls) => [...ls, line]);
    focusLabel(line.id);
  };
  const patch = (id: string, change: Partial<Line>) =>
    onChange((ls) => ls.map((l) => (l.id === id ? { ...l, ...change } : l)));
  const remove = (line: Line) => {
    const index = lines.findIndex((l) => l.id === line.id);
    onChange((ls) => ls.filter((l) => l.id !== line.id));
    toast(t("lines.removed"), {
      action: {
        label: t("common:actions.cancel"),
        onClick: () =>
          onChange((ls) => (ls.some((l) => l.id === line.id) ? ls : [...ls.slice(0, index), line, ...ls.slice(index)])),
      },
    });
  };
  const duplicate = (line: Line) => {
    const copy = { ...line, id: crypto.randomUUID() };
    onChange((ls) => ls.flatMap((l) => (l.id === line.id ? [l, copy] : [l])));
  };

  const [announce, setAnnounce] = useState("");
  const move = (from: number, to: number, focusHandle = false) => {
    if (to < 0 || to >= lines.length || to === from) return;
    const id = lines[from]?.id;
    onChange((ls) => moveLine(ls, from, to));
    setAnnounce(t("lines.moved", { position: to + 1 }));
    if (focusHandle && id) requestAnimationFrame(() => document.getElementById(`line-${id}-handle`)?.focus());
  };

  // Glisser-déposer à la poignée : les centres des lignes sont mesurés au départ ; la ligne tirée suit le pointeur,
  // les autres s'écartent pour montrer la place visée.
  const listRef = useRef<HTMLDivElement>(null);
  const origin = useRef<{ y: number; centers: number[] }>({ y: 0, centers: [] });
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragHandlers = (index: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 || readOnly) return;
      const rows = [...(listRef.current?.querySelectorAll<HTMLElement>("[data-line-row]") ?? [])];
      const rects = rows.map((r) => r.getBoundingClientRect());
      origin.current = { y: e.clientY, centers: rects.map((r) => r.top + r.height / 2) };
      e.currentTarget.setPointerCapture(e.pointerId);
      setDrag({ from: index, over: index, dy: 0, height: rects[index]?.height ?? 0 });
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!drag) return;
      const dy = e.clientY - origin.current.y;
      const center = (origin.current.centers[drag.from] ?? 0) + dy;
      const over = origin.current.centers.filter((c, i) => i !== drag.from && c < center).length;
      setDrag({ ...drag, dy, over });
    },
    onPointerUp: () => {
      if (drag) move(drag.from, drag.over);
      setDrag(null);
    },
    onPointerCancel: () => setDrag(null),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      move(index, index + (e.key === "ArrowUp" ? -1 : 1), true);
    },
  });
  /** Décalage d'une ligne pendant le glisser-déposer. */
  const offset = (i: number) => {
    if (!drag) return 0;
    if (i === drag.from) return drag.dy;
    if (drag.from < drag.over && i > drag.from && i <= drag.over) return -drag.height;
    if (drag.from > drag.over && i >= drag.over && i < drag.from) return drag.height;
    return 0;
  };

  return (
    <DocSection id="lines" title={t("sections.lines")} complete={complete} showStatus={showErrors}>
      <div role="table" aria-label={t("sections.lines")} className="grid" ref={listRef}>
        <div
          role="row"
          className={cn("text-muted-foreground hidden border-b pb-2 text-xs font-medium md:grid", COLUMNS)}
        >
          <span role="columnheader" className="px-2.5">
            {t("lines.columns.label")}
          </span>
          <span role="columnheader" className="px-2.5 text-right">
            {t("lines.columns.quantity")}
          </span>
          <span role="columnheader" className="px-2.5">
            {t("lines.columns.unit")}
          </span>
          <span role="columnheader" className="px-2.5 text-right">
            {t("lines.columns.unitPrice")}
          </span>
          <span role="columnheader" className="px-2.5 text-right">
            {t("lines.columns.discount")}
          </span>
          <span role="columnheader" className="px-2.5">
            {t("lines.columns.vat")}
          </span>
          <span role="columnheader" className="px-2.5 text-right">
            {t("lines.columns.net")}
          </span>
          <span role="columnheader" className="sr-only">
            {t("common:actions.more")}
          </span>
        </div>

        {lines.map((line, i) => (
          <LineRow
            key={line.id}
            line={line}
            handle={lines.length > 1 ? dragHandlers(i) : undefined}
            offset={offset(i)}
            dragging={drag?.from === i}
            settling={drag !== null}
            onMoveUp={i > 0 ? () => move(i, i - 1) : undefined}
            onMoveDown={i < lines.length - 1 ? () => move(i, i + 1) : undefined}
            onChange={(change) => patch(line.id, change)}
            onRemove={() => remove(line)}
            onDuplicate={() => duplicate(line)}
            vatFranchise={vatFranchise}
            showErrors={showErrors}
            readOnly={readOnly}
          />
        ))}

        {lines.length === 0 && (
          <div className="grid justify-items-center gap-1 border-b py-8 text-center text-sm">
            <p className="font-medium">{t("lines.empty")}</p>
            <p className="text-muted-foreground">{t("lines.emptyHint")}</p>
          </div>
        )}
      </div>

      {!readOnly && <AddLine onAdd={append} />}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </DocSection>
  );
}

function LineRow({
  line,
  handle,
  offset,
  dragging,
  settling,
  onMoveUp,
  onMoveDown,
  onChange,
  onRemove,
  onDuplicate,
  vatFranchise,
  showErrors,
  readOnly,
}: {
  line: Line;
  /** Poignée de déplacement (absente s'il n'y a qu'une ligne). */
  handle?: React.ComponentProps<"button">;
  /** Décalage vertical pendant un glisser-déposer (px). */
  offset: number;
  dragging: boolean;
  /** Un glisser-déposer est en cours : les autres lignes glissent en douceur. */
  settling: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onChange: (change: Partial<Line>) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  vatFranchise: boolean;
  showErrors: boolean;
  readOnly?: boolean;
}) {
  const { t } = useTranslation(["facturier", "articles", "common"]);
  const locale = useLocale();
  const [detailOpen, setDetailOpen] = useState(line.detail !== "");
  const issues = showErrors ? new Set(lineIssues(line)) : new Set<string>();
  const invalid = (field: string) => (issues.has(field) ? true : undefined);
  const vatLabel = (rate: VatRate) => `${formatNumber(locale, vatPercent(rate))} %`;
  const unitItems = UNITS.map((u) => ({ value: u, label: t(`articles:units.${u}`) }));
  const vatItems = VAT_RATES.map((r) => ({ value: r, label: vatLabel(r) }));

  return (
    <div
      role="row"
      data-line-row
      style={offset ? { transform: `translateY(${offset}px)` } : undefined}
      className={cn(
        "group/line animate-in fade-in-0 slide-in-from-top-1 relative grid grid-cols-2 gap-2 border-b py-3 duration-200 md:py-1.5",
        COLUMNS,
        settling && !dragging && "transition-transform",
        dragging && "bg-background ring-border z-10 rounded-md shadow-lg ring-1",
      )}
    >
      {handle && !readOnly && (
        <button
          type="button"
          id={`line-${line.id}-handle`}
          aria-label={t("lines.drag", { label: line.label || t("lines.untitled") })}
          className={cn(
            "text-muted-foreground hover:bg-muted absolute top-2 -left-7 hidden size-6 cursor-grab touch-none items-center justify-center rounded transition-opacity md:flex",
            "opacity-0 group-hover/line:opacity-100 focus-visible:opacity-100",
            dragging && "cursor-grabbing opacity-100",
          )}
          {...handle}
        >
          <GripVertical className="size-4" />
        </button>
      )}
      <div role="cell" className="col-span-2 grid gap-0.5 md:col-span-1">
        <Input
          id={`line-${line.id}-label`}
          value={line.label}
          readOnly={readOnly}
          onChange={(e) => onChange({ label: e.target.value })}
          placeholder={t("lines.labelPlaceholder")}
          aria-label={t("lines.columns.label")}
          aria-invalid={invalid("label")}
          className={cn(GHOST_FIELD, "h-8 font-medium")}
        />
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2.5">
          <KindSwitch
            value={line.kind}
            onChange={(kind) => onChange({ kind })}
            locked={line.articleId !== null || Boolean(readOnly)}
          />
          {line.code && <span className="text-muted-foreground text-xs">{t("lines.code", { code: line.code })}</span>}
        </div>
        {detailOpen ? (
          <Textarea
            value={line.detail}
            readOnly={readOnly}
            maxLength={DETAIL_MAX}
            onChange={(e) => onChange({ detail: e.target.value })}
            onBlur={() => !line.detail && setDetailOpen(false)}
            placeholder={t("lines.detailPlaceholder")}
            aria-label={t("lines.detailPlaceholder")}
            className={cn(GHOST_FIELD, "text-muted-foreground min-h-8 resize-none py-1 text-xs md:text-xs")}
          />
        ) : (
          !readOnly && (
            <button
              type="button"
              onClick={() => {
                setDetailOpen(true);
                requestAnimationFrame(() =>
                  document.querySelector<HTMLTextAreaElement>(`#line-${line.id}-label ~ textarea`)?.focus(),
                );
              }}
              className="text-muted-foreground hover:text-foreground w-fit px-2.5 text-left text-xs opacity-100 transition-opacity focus-visible:opacity-100 md:opacity-0 md:group-hover/line:opacity-100"
            >
              + {t("lines.addDetail")}
            </button>
          )
        )}
      </div>

      <Cell label={t("lines.columns.quantity")}>
        <Input
          value={line.quantity}
          readOnly={readOnly}
          inputMode="decimal"
          onChange={(e) => onChange({ quantity: e.target.value })}
          aria-label={t("lines.columns.quantity")}
          aria-invalid={invalid("quantity")}
          className={cn(GHOST_FIELD, "h-8 text-right tabular-nums")}
        />
      </Cell>
      <Cell label={t("lines.columns.unit")}>
        <Select
          items={unitItems}
          value={line.unit}
          disabled={readOnly}
          onValueChange={(v) => v && onChange({ unit: v as Line["unit"] })}
        >
          <SelectTrigger size="sm" aria-label={t("lines.columns.unit")} className={cn(GHOST_FIELD, "w-full")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {unitItems.map((u) => (
              <SelectItem key={u.value} value={u.value}>
                {u.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Cell>
      <Cell label={t("lines.columns.unitPrice")}>
        <AmountInput
          value={line.unitPrice}
          readOnly={readOnly}
          onValueChange={(unitPrice) => onChange({ unitPrice })}
          aria-label={t("lines.columns.unitPrice")}
          aria-invalid={invalid("unitPrice")}
          currency={null}
          groupClassName={cn(GHOST_FIELD, "h-8")}
          className="text-right tabular-nums"
        />
      </Cell>
      <Cell label={t("lines.columns.discount")}>
        <div className="relative">
          <Input
            value={line.discount}
            readOnly={readOnly}
            inputMode="decimal"
            placeholder="0"
            onChange={(e) => onChange({ discount: e.target.value })}
            aria-label={t("lines.columns.discount")}
            aria-invalid={invalid("discount")}
            className={cn(GHOST_FIELD, "h-8 pr-6 text-right tabular-nums")}
          />
          <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-xs">
            %
          </span>
        </div>
      </Cell>
      <Cell label={t("lines.columns.vat")}>
        <Select
          items={vatItems}
          value={line.vatRate}
          disabled={readOnly || vatFranchise}
          onValueChange={(v) => v && onChange({ vatRate: v as VatRate })}
        >
          <SelectTrigger size="sm" aria-label={t("lines.columns.vat")} className={cn(GHOST_FIELD, "w-full")}>
            {vatFranchise ? <span>—</span> : <SelectValue />}
          </SelectTrigger>
          <SelectContent>
            {vatItems.map((v) => (
              <SelectItem key={v.value} value={v.value}>
                {t(`articles:vatRates.${v.value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Cell>
      <Cell label={t("lines.columns.net")}>
        <p className="flex h-8 items-center justify-end px-2.5 text-sm font-medium tabular-nums">
          {formatCents(lineNet(line), locale)}
        </p>
      </Cell>
      <div role="cell" className="col-span-2 flex justify-end md:col-span-1 md:block">
        {!readOnly && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="opacity-100 transition-opacity focus-visible:opacity-100 data-popup-open:opacity-100 md:opacity-0 md:group-hover/line:opacity-100"
                  aria-label={t("lines.actionsFor", { label: line.label || t("lines.untitled") })}
                />
              }
            >
              <MoreHorizontal />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={onDuplicate}>
                <Copy /> {t("lines.duplicate")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onMoveUp} disabled={!onMoveUp}>
                <ArrowUp /> {t("lines.moveUp")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onMoveDown} disabled={!onMoveDown}>
                <ArrowDown /> {t("lines.moveDown")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onRemove}>
                <Trash2 /> {t("lines.remove")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {issues.size > 0 && (
        <p role="cell" className="text-destructive col-span-2 px-2.5 text-xs md:col-span-8">
          {[...issues].map((i) => t(`lines.errors.${i as "label"}`)).join(" · ")}
        </p>
      )}
    </div>
  );
}

/**
 * Nature de la ligne (bien ou service), qui donne la catégorie de l'opération. Choisie pour une ligne libre ; celle
 * de l'article sinon (verrouillée : elle se modifie dans la base article).
 */
function KindSwitch({
  value,
  onChange,
  locked,
}: {
  value: Line["kind"];
  onChange: (kind: Line["kind"]) => void;
  locked: boolean;
}) {
  const { t } = useTranslation(["facturier"]);
  if (locked) {
    return (
      <span title={t("lines.kindFromArticle")} className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-xs">
        {t(`lines.kinds.${value}`)}
      </span>
    );
  }
  return (
    <span role="radiogroup" aria-label={t("lines.kindLabel")} className="bg-muted inline-flex rounded-md p-0.5">
      {ARTICLE_KINDS.map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          onClick={() => onChange(k)}
          className={cn("h-5 rounded px-1.5 text-xs transition-colors", {
            "bg-background text-foreground font-medium shadow-sm": value === k,
            "text-muted-foreground hover:text-foreground": value !== k,
          })}
        >
          {t(`lines.kinds.${k}`)}
        </button>
      ))}
    </span>
  );
}

/** Cellule : libellé visible sur mobile seulement (le tableau a ses en-têtes sur bureau). */
function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="cell" className="grid gap-1">
      <span aria-hidden className="text-muted-foreground px-2.5 text-xs md:hidden">
        {label}
      </span>
      {children}
    </div>
  );
}

/** « + Ajouter une ligne » : recherche d'article sur place, ligne libre, nouvel article. */
function AddLine({ onAdd }: { onAdd: (line: Line) => void }) {
  const { t } = useTranslation(["facturier", "articles", "common"]);
  const locale = useLocale();
  const { articles, add } = useArticles();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState<number | null>(null);

  const q = foldText(query.trim());
  const found = articles
    .filter((a) => a.active && (!q || foldText(`${a.code} ${a.label}`).includes(q)))
    .sort((a, b) => a.code.localeCompare(b.code, "fr", { numeric: true }));

  const pick = (article?: Article) => {
    onAdd(newLine(crypto.randomUUID(), article));
    setOpen(false);
    setQuery("");
  };

  return (
    <>
      <Popover
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setQuery("");
        }}
      >
        <PopoverTrigger
          render={
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground w-fit">
              <Plus /> {t("lines.add")}
            </Button>
          }
        />
        <PopoverContent align="start" className="w-[min(30rem,calc(100vw-2rem))] gap-0 p-0">
          <div className="relative border-b">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && found[0]) {
                  e.preventDefault();
                  pick(found[0]);
                }
              }}
              placeholder={t("lines.search")}
              aria-label={t("lines.search")}
              className="h-11 rounded-none border-0 pl-9 shadow-none focus-visible:ring-0 dark:bg-transparent"
            />
          </div>
          <ul className="max-h-72 overflow-y-auto p-1">
            {found.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => pick(a)}
                  className="hover:bg-accent flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm"
                >
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate font-medium">
                      <span className="text-muted-foreground font-normal">{a.code} · </span>
                      {a.label}
                    </span>
                    <span className="text-muted-foreground truncate text-xs">
                      {[
                        a.unitPriceCents === null ? "—" : formatCents(a.unitPriceCents, locale),
                        `${formatNumber(locale, vatPercent(a.vatRate))} %`,
                        t(`articles:units.${a.unit}`),
                      ].join(" · ")}
                    </span>
                  </span>
                  {hasIssues(a) && (
                    <span title={t("lines.articleIssue")} className="text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="size-4" aria-hidden />
                      <span className="sr-only">{t("lines.articleIssue")}</span>
                    </span>
                  )}
                  <Plus className="text-muted-foreground size-4" aria-hidden />
                </button>
              </li>
            ))}
            {found.length === 0 && (
              <li className="text-muted-foreground px-2 py-6 text-center text-sm">{t("lines.noArticle")}</li>
            )}
          </ul>
          <div className="grid grid-cols-2 gap-1 border-t p-1">
            <button
              type="button"
              onClick={() => pick()}
              className="hover:bg-accent flex items-center gap-2 rounded-md px-2 py-2 text-sm"
            >
              <TextCursorInput className="size-4" /> {t("lines.freeLine")}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setCreating(Date.now());
              }}
              className="hover:bg-accent flex items-center gap-2 rounded-md px-2 py-2 text-sm"
            >
              <PackagePlus className="size-4" /> {t("lines.newArticle")}
            </button>
          </div>
        </PopoverContent>
      </Popover>
      {creating !== null && (
        <ArticleSheet
          key={creating}
          others={articles}
          onClose={() => setCreating(null)}
          onSave={(draft) => {
            const article = add(draft);
            toast.success(t("lines.articleCreated"));
            onAdd(newLine(crypto.randomUUID(), article));
          }}
        />
      )}
    </>
  );
}
