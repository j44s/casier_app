"use client";

import { CalendarRange, ChevronDown, Search, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type * as React from "react";
import { useState } from "react";

import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { Input } from "./input";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { cn } from "../lib/utils";
import { DEFAULT_LOCALE, intlLocale, type Locale, translator } from "@casier/core/i18n";
import { useLocale, useTranslation } from "../hooks/use-i18n";
import { foldText } from "@casier/core/text";
import { addDays, localDay, today as currentDay } from "@casier/core/dates";

export type FacetOption = { value: string; label: string; count: number; icon?: React.ReactNode };

/** Bouton de filtre de la barre : pointillé quand vide, plein avec un résumé quand actif. */
function FilterButton({
  icon: Icon,
  label,
  summary,
  active,
  ...props
}: React.ComponentProps<typeof Button> & { icon: LucideIcon; label: string; summary?: string; active: boolean }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={cn("h-9 gap-1.5", { "border-primary/40 bg-primary/5": active, "border-dashed": !active })}
      {...props}
    >
      <Icon className="text-muted-foreground" />
      {label}
      {summary && (
        <span className="bg-primary/15 text-primary max-w-40 truncate rounded px-1.5 py-0.5 text-xs font-medium">
          {summary}
        </span>
      )}
      <ChevronDown className="text-muted-foreground" />
    </Button>
  );
}

/**
 * Filtre à choix multiple : recherche dans les options, cases à cocher et nombre de résultats
 * pour chaque option (calculé avec les autres filtres déjà appliqués).
 */
export function FacetFilter({
  icon,
  label,
  options,
  selected,
  onChange,
  searchPlaceholder,
}: {
  icon: LucideIcon;
  label: string;
  options: FacetOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  /** Affiche un champ de recherche dans la liste. */
  searchPlaceholder?: string;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const shown = query ? options.filter((o) => foldText(o.label).includes(foldText(query))) : options;
  const summary =
    selected.length === 0
      ? undefined
      : selected.length === 1
        ? options.find((o) => o.value === selected[0])?.label
        : t("filters.selected", { count: selected.length });
  const toggle = (value: string) =>
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);

  return (
    <Popover onOpenChange={(open) => !open && setQuery("")}>
      <PopoverTrigger
        render={<FilterButton icon={icon} label={label} summary={summary} active={selected.length > 0} />}
      />
      <PopoverContent align="start" className="w-72 gap-0 p-0">
        {searchPlaceholder && (
          <label className="flex h-10 items-center gap-2 border-b px-3">
            <Search className="text-muted-foreground size-4 shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
        )}
        <ul className="max-h-72 overflow-y-auto p-1">
          {shown.map((o) => (
            <li key={o.value}>
              <label
                className={cn(
                  "hover:bg-muted flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm",
                  o.count === 0 && !selected.includes(o.value) && "opacity-50",
                )}
              >
                <Checkbox checked={selected.includes(o.value)} onCheckedChange={() => toggle(o.value)} />
                {o.icon}
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                <span className="text-muted-foreground text-xs tabular-nums">{o.count}</span>
              </label>
            </li>
          ))}
          {!shown.length && (
            <li className="text-muted-foreground px-2 py-3 text-center text-sm">{t("states.noResults")}</li>
          )}
        </ul>
        {selected.length > 0 && (
          <div className="border-t p-1">
            <Button variant="ghost" size="sm" className="w-full" onClick={() => onChange([])}>
              {t("filters.clearSelection")}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/* ---------- période ---------- */

type Period = { from: string; to: string };
export const NO_PERIOD: Period = { from: "", to: "" };

/** Raccourcis de période, calculés à l'ouverture (dates locales). */
function presets(locale: Locale): { id: string; label: string; period: Period }[] {
  const t = translator(locale);
  const now = new Date();
  const today = currentDay();
  const shift = (days: number) => addDays(today, -days);
  return [
    { id: "today", label: t("filters.presets.today"), period: { from: today, to: today } },
    { id: "yesterday", label: t("filters.presets.yesterday"), period: { from: shift(1), to: shift(1) } },
    { id: "7d", label: t("filters.presets.7d"), period: { from: shift(6), to: today } },
    { id: "30d", label: t("filters.presets.30d"), period: { from: shift(29), to: today } },
    {
      id: "month",
      label: t("filters.presets.month"),
      period: { from: localDay(new Date(now.getFullYear(), now.getMonth(), 1)), to: today },
    },
  ];
}

const shortDate = (day: string, locale: Locale) =>
  new Date(`${day}T00:00`).toLocaleDateString(intlLocale(locale), { day: "numeric", month: "short" });

/** Libellé court d'une période (raccourci reconnu, ou « 3 déc. → 9 déc. »). Français par défaut (ADR 0009). */
export function periodLabel(p: Period, locale: Locale = DEFAULT_LOCALE): string | undefined {
  if (!p.from && !p.to) return undefined;
  const preset = presets(locale).find((x) => x.period.from === p.from && x.period.to === p.to);
  if (preset) return preset.label;
  const t = translator(locale);
  if (p.from && p.to)
    return p.from === p.to ? shortDate(p.from, locale) : `${shortDate(p.from, locale)} → ${shortDate(p.to, locale)}`;
  return p.from
    ? t("filters.since", { date: shortDate(p.from, locale) })
    : t("filters.until", { date: shortDate(p.to, locale) });
}

/** Filtre de période : raccourcis en un clic, ou dates « du / au » dans le même menu. */
export function PeriodFilter({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const locale = useLocale();
  const { t } = useTranslation();
  const invalid = Boolean(value.from && value.to && value.from > value.to);
  const list = presets(locale);
  return (
    <Popover>
      <PopoverTrigger
        render={
          <FilterButton
            icon={CalendarRange}
            label={t("filters.period")}
            summary={periodLabel(value, locale)}
            active={Boolean(value.from || value.to)}
          />
        }
      />
      <PopoverContent align="start" className="w-80 gap-3 p-3">
        <div className="flex flex-wrap gap-1.5">
          {list.map((p) => {
            const active = p.period.from === value.from && p.period.to === value.to;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(active ? NO_PERIOD : p.period)}
                className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", {
                  "border-primary bg-primary text-primary-foreground": active,
                  "hover:bg-muted": !active,
                })}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2 border-t pt-3">
          <label className="grid gap-1 text-xs font-medium">
            {t("filters.from")}
            <Input
              type="date"
              value={value.from}
              max={value.to || undefined}
              onChange={(e) => onChange({ ...value, from: e.target.value })}
              aria-invalid={invalid}
            />
          </label>
          <label className="grid gap-1 text-xs font-medium">
            {t("filters.to")}
            <Input
              type="date"
              value={value.to}
              min={value.from || undefined}
              onChange={(e) => onChange({ ...value, to: e.target.value })}
              aria-invalid={invalid}
            />
          </label>
        </div>
        {invalid && <p className="text-destructive text-xs">{t("filters.invalidPeriod")}</p>}
        {(value.from || value.to) && (
          <Button variant="ghost" size="sm" onClick={() => onChange(NO_PERIOD)}>
            {t("filters.clearPeriod")}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Puce d'un filtre actif, avec croix de retrait. */
export function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  const { t } = useTranslation();
  return (
    <span className="bg-muted inline-flex max-w-full items-center gap-1 rounded-full py-1 pr-1 pl-3 text-xs font-medium">
      <span className="truncate">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("filters.removeFilter", { label })}
        className="hover:bg-foreground/10 grid size-5 shrink-0 place-items-center rounded-full"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}
