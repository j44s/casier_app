"use client";

import { Building2, Mail, MailOpen, RotateCcw, Search, Shapes, Tag, Trash2 } from "lucide-react";
import type * as React from "react";

import { useServices } from "@casier/account/lib/access-store";
import { COMPANIES, companyById } from "@casier/core/companies";
import { Button } from "@casier/ui/components/button";
import {
  FacetFilter,
  type FacetOption,
  FilterChip,
  NO_PERIOD,
  PeriodFilter,
  periodLabel,
} from "@casier/ui/components/filters";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { type FacetKey, type Filters, matches } from "../domain/filters";
import {
  type AppNotification,
  companyKey,
  type Domain,
  DOMAINS,
  EVENT_TYPES,
  eventAllowed,
  type EventType,
  PERSONAL,
} from "../domain/notification";
import { EventIcon } from "./event-icon";
import { useNotificationLabels } from "./use-labels";

export const EMPTY_FILTERS: Filters = {
  query: "",
  status: "all",
  companies: [],
  types: [],
  domains: [],
  period: NO_PERIOD,
};

type Chip = { key: string; label: string; onRemove: () => void };

/** Filtres actifs, affichés en pastilles qu'on peut retirer une à une. */
export function useFilterChips(filters: Filters, set: (patch: Partial<Filters>) => void): Chip[] {
  const { t } = useTranslation("notifications");
  const locale = useLocale();
  const { eventLabel, domainLabel } = useNotificationLabels();
  const period = periodLabel(filters.period, locale);
  return [
    ...(filters.query.trim()
      ? [{ key: "q", label: t("toolbar.query", { query: filters.query.trim() }), onRemove: () => set({ query: "" }) }]
      : []),
    ...(filters.status === "unread"
      ? [{ key: "s", label: t("toolbar.unread"), onRemove: () => set({ status: "all" }) }]
      : []),
    ...filters.companies.map((c) => ({
      key: `c-${c}`,
      label: c === PERSONAL ? t("personal") : (companyById(c)?.name ?? c),
      onRemove: () => set({ companies: filters.companies.filter((x) => x !== c) }),
    })),
    ...filters.types.map((type) => ({
      key: `t-${type}`,
      label: eventLabel(type as EventType),
      onRemove: () => set({ types: filters.types.filter((x) => x !== type) }),
    })),
    ...filters.domains.map((d) => ({
      key: `d-${d}`,
      label: domainLabel(d as Domain),
      onRemove: () => set({ domains: filters.domains.filter((x) => x !== d) }),
    })),
    ...(period ? [{ key: "p", label: period, onRemove: () => set({ period: NO_PERIOD }) }] : []),
  ];
}

/**
 * Barre de filtres de la liste, collée en haut au défilement : recherche, statut, entreprise, type, domaine, période ;
 * en dessous, les filtres actifs (ou les actions sur la sélection), le nombre de résultats et « Tout marquer comme lu ».
 */
export function NotificationToolbar({
  notifications,
  filters,
  chips,
  onChange,
  resultCount,
  unreadCount,
  selectedCount,
  onBulk,
  onClearSelection,
  onMarkAllRead,
}: {
  /** Notifications visibles, avant filtres (pour compter les résultats de chaque option). */
  notifications: AppNotification[];
  filters: Filters;
  chips: Chip[];
  onChange: (patch: Partial<Filters>) => void;
  resultCount: number;
  unreadCount: number;
  selectedCount: number;
  onBulk: (action: "read" | "unread" | "delete") => void;
  onClearSelection: () => void;
  onMarkAllRead: () => void;
}) {
  const { t } = useTranslation(["notifications", "common"]);
  const { eventLabel, domainLabel, searchText } = useNotificationLabels();
  // Nombre de résultats par option, avec les autres filtres appliqués.
  const facet = (
    key: FacetKey,
    values: { value: string; label: string; icon?: React.ReactNode }[],
    of: (n: AppNotification) => string,
  ): FacetOption[] => {
    const base = notifications.filter((n) => matches(n, filters, searchText, key));
    return values.map((v) => ({ ...v, count: base.filter((n) => of(n) === v.value).length }));
  };
  const companyOptions = facet(
    "companies",
    [...COMPANIES.map((c) => ({ value: c.id, label: c.name })), { value: PERSONAL, label: t("personal") }],
    companyKey,
  );
  // Types proposés au filtre : ceux des services accessibles.
  const { can } = useServices();
  const typeOptions = facet(
    "types",
    EVENT_TYPES.filter((type) => eventAllowed(type, can)).map((type) => ({
      value: type,
      label: eventLabel(type),
      icon: <EventIcon type={type} className="size-5 [&_svg]:size-3" />,
    })),
    (n) => n.type,
  );
  const domainOptions = facet(
    "domains",
    DOMAINS.map((d) => ({ value: d, label: domainLabel(d) })),
    (n) => n.domain,
  );

  return (
    <div className="bg-background/90 sticky top-26 z-[5] grid gap-3 border-b py-3 backdrop-blur">
      <div className="flex flex-wrap items-center gap-2">
        <label className="bg-muted/60 focus-within:ring-ring/50 flex h-9 w-full items-center gap-2 rounded-md border px-3 focus-within:ring-[3px] sm:w-72">
          <Search className="text-muted-foreground size-4 shrink-0" />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            placeholder={t("toolbar.search")}
            aria-label={t("toolbar.search")}
            className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <div
          role="radiogroup"
          aria-label={t("toolbar.status")}
          className="bg-muted/60 flex h-9 items-center rounded-md border p-0.5"
        >
          {(
            [
              ["all", t("toolbar.all")],
              ["unread", unreadCount ? t("toolbar.unreadCount", { n: unreadCount }) : t("toolbar.unread")],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={filters.status === value}
              onClick={() => onChange({ status: value })}
              className={cn("h-full rounded px-3 text-sm font-medium transition-colors", {
                "bg-background shadow-sm": filters.status === value,
                "text-muted-foreground hover:text-foreground": filters.status !== value,
              })}
            >
              {label}
            </button>
          ))}
        </div>
        <FacetFilter
          icon={Building2}
          label={t("toolbar.company")}
          options={companyOptions}
          selected={filters.companies}
          onChange={(companies) => onChange({ companies })}
          searchPlaceholder={t("toolbar.searchCompany")}
        />
        <FacetFilter
          icon={Shapes}
          label={t("toolbar.eventType")}
          options={typeOptions}
          selected={filters.types}
          onChange={(types) => onChange({ types })}
        />
        <FacetFilter
          icon={Tag}
          label={t("toolbar.domain")}
          options={domainOptions}
          selected={filters.domains}
          onChange={(domains) => onChange({ domains })}
        />
        <PeriodFilter value={filters.period} onChange={(period) => onChange({ period })} />
      </div>

      <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
        {selectedCount > 0 ? (
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-2 text-sm font-medium">{t("toolbar.selected", { count: selectedCount })}</span>
            <Button variant="ghost" size="sm" onClick={() => onBulk("read")}>
              <MailOpen /> {t("toolbar.markRead")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onBulk("unread")}>
              <Mail /> {t("toolbar.markUnread")}
            </Button>
            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onBulk("delete")}>
              <Trash2 /> {t("common:actions.delete")}
            </Button>
            <Button variant="link" size="sm" onClick={onClearSelection}>
              {t("toolbar.clearSelection")}
            </Button>
          </div>
        ) : (
          <ul className="flex flex-wrap items-center gap-1.5">
            {chips.map((c) => (
              <li key={c.key}>
                <FilterChip label={c.label} onRemove={c.onRemove} />
              </li>
            ))}
            {chips.length > 0 && (
              <li>
                <Button variant="link" size="sm" className="h-auto" onClick={() => onChange(EMPTY_FILTERS)}>
                  <RotateCcw /> {t("common:table.resetFilters")}
                </Button>
              </li>
            )}
          </ul>
        )}
        <div className="ml-auto flex items-center gap-3">
          <p className="text-muted-foreground text-sm" aria-live="polite">
            {t("toolbar.results", { count: resultCount })}
          </p>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={onMarkAllRead}>
              <MailOpen /> {t("toolbar.markAllRead")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
