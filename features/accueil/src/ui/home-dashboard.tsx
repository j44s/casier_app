"use client";

import { LayoutGrid, Mail, MessagesSquare, Plus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import type * as React from "react";

import { useServices } from "@casier/account/lib/access-store";
import type { ServiceId } from "@casier/core/services";
import { Button } from "@casier/ui/components/button";
import { PageStack } from "@casier/ui/components/page-stack";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useDashboard } from "../application/use-dashboard";
import { useHomeLayout } from "../application/use-home-layout";
import { GRID, maxSizeIn, minSizeIn, placedWidgets } from "../domain/layout";
import { useScreenColumns } from "./use-screen-columns";
import {
  AutoHeightMeasure,
  gridOf,
  isWidgetAutoHeight,
  isWidgetScrollable,
  useWidgetInfo,
  WidgetView,
} from "./widgets";

import { cn } from "@casier/ui/lib/utils";

/** Raccourcis vers les non-lus, chacun avec son compteur (`unread`, voir `useDashboard`) ; hors de la grille. */
const QUICK_LINKS: {
  icon: LucideIcon;
  service: ServiceId;
  unread: "emails" | "messages";
  href: string;
}[] = [
  { icon: Mail, service: "email", unread: "emails", href: "/emails?filtre=non-lus" },
  {
    icon: MessagesSquare,
    service: "messagerie",
    unread: "messages",
    href: "/messagerie?filtre=non-lues",
  },
];

export function HomeDashboard() {
  const { t } = useTranslation(["accueil", "common"]);
  const data = useDashboard();
  // Nombre de colonnes selon la largeur de l'écran : chaque taille d'écran a sa disposition.
  const cols = useScreenColumns();
  const grid = gridOf(cols);
  const { layoutFor } = useHomeLayout();
  const layout = layoutFor(grid);
  const [measuredRows, setMeasuredRows] = useState<Record<string, number>>({});
  const setWidgetRows = useCallback(
    (id: string, rows: number) => {
      const min = minSizeIn(grid, id).h;
      const max = maxSizeIn(grid, id).h;
      const clamped = max === undefined ? Math.max(min, rows) : Math.min(Math.max(min, rows), max);
      setMeasuredRows((prev) => (prev[id] === clamped ? prev : { ...prev, [id]: clamped }));
    },
    [grid],
  );
  // Blocs et liens des services auxquels l'utilisateur n'a pas accès : masqués, quelle que soit la disposition.
  const { can } = useServices();
  const { available } = useWidgetInfo();
  const effectiveLayout = useMemo(
    () =>
      layout.map((p) =>
        isWidgetAutoHeight(p.id) && measuredRows[p.id] !== undefined ? { ...p, h: measuredRows[p.id]! } : p,
      ),
    [layout, measuredRows],
  );
  const shown = placedWidgets(effectiveLayout, cols, available);

  return (
    <PageStack className="pt-6">
      <div className="grid page-container gap-6">
        {/* raccourcis (hors de la grille) */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h1 className="sr-only">{t("title")}</h1>
          <nav aria-label={t("shortcuts.label")} className="flex flex-wrap gap-1">
            {QUICK_LINKS.filter(({ service }) => can(service)).map(({ icon: Icon, unread, href }) => {
              const count = unread === "emails" ? data.unreadEmails : data.unreadMessages;
              return (
                <Link
                  key={unread}
                  href={href}
                  className="hover:bg-muted flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium"
                >
                  <Icon className="text-primary size-4" />
                  {t(`shortcuts.${unread}`)}
                  {count > 0 && (
                    <span className="bg-primary text-primary-foreground grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs tabular-nums">
                      {count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
          <Link
            href="/reglages-accueil"
            className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 text-sm"
          >
            <LayoutGrid className="size-4" /> {t("customize")}
          </Link>
        </div>

        {shown.length === 0 && (
          <div className="grid justify-items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
            <LayoutGrid className="text-muted-foreground size-8" aria-hidden="true" />
            <p className="font-semibold">{t("empty.title")}</p>
            <p className="text-muted-foreground max-w-md text-sm">{t("empty.text")}</p>
            <Button nativeButton={false} render={<Link href="/reglages-accueil?ajouter" />}>
              <Plus /> {t("empty.action")}
            </Button>
          </div>
        )}

        {/*
          Grille des widgets, à la position et à la taille choisies (réglage « Accueil ») pour le nombre de colonnes de
          cet écran (12, 9, 6 ou 4).
        */}
        <div
          className="grid auto-rows-(--row) grid-cols-(--cols) gap-x-4"
          style={
            {
              "--row": `${GRID.rowHeight}px`,
              "--cols": `repeat(${cols}, minmax(0, 1fr))`,
            } as React.CSSProperties
          }
        >
          {shown.map(({ id, x, y, w, h }) => (
            <div
              key={id}
              // Le retrait bas de la case fait l'espace avec le bloc du dessous (lignes de 8 px sans écart).
              className="col-(--col) row-(--line) min-w-0 pb-(--gap)"
              style={
                {
                  "--col": `${x + 1} / span ${w}`,
                  "--line": `${y + 1} / span ${h}`,
                  "--gap": `${GRID.gap}px`,
                } as React.CSSProperties
              }
            >
              {isWidgetAutoHeight(id) ? (
                <AutoHeightMeasure onRows={(rows) => setWidgetRows(id, rows)}>
                  <WidgetView id={id} w={w} h={h} cols={cols} />
                </AutoHeightMeasure>
              ) : (
                <div
                  className={cn({
                    "h-full overflow-auto": isWidgetScrollable(id),
                    "h-full overflow-hidden": !isWidgetScrollable(id),
                  })}
                >
                  <WidgetView id={id} w={w} h={h} cols={cols} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </PageStack>
  );
}
