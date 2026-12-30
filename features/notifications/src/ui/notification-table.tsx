"use client";

import { ChevronRight } from "lucide-react";
import { Fragment } from "react";

import { dateGroup, formatFull, formatRelative } from "@casier/core/dates";
import { Button } from "@casier/ui/components/button";
import { Checkbox } from "@casier/ui/components/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { AppNotification } from "../domain/notification";
import { EventIcon } from "./event-icon";
import { useNotificationLabels } from "./use-labels";

/**
 * Tableau des notifications filtrées, groupées par date (« Aujourd'hui », « Hier »…), avec sélection multiple.
 * Seules les `visible` premières sont affichées ; « Charger plus » en ajoute.
 */
export function NotificationTable({
  notifications,
  visible,
  onShowMore,
  selected,
  onSelectedChange,
  onOpen,
}: {
  notifications: AppNotification[];
  visible: number;
  onShowMore: () => void;
  selected: ReadonlySet<string>;
  onSelectedChange: (selected: Set<string>) => void;
  onOpen: (n: AppNotification) => void;
}) {
  const { t } = useTranslation("notifications");
  const locale = useLocale();
  const { eventLabel, domainLabel, companyLabel } = useNotificationLabels();
  const now = new Date();
  const selectedCount = notifications.filter((n) => selected.has(n.id)).length;
  const allSelected = notifications.length > 0 && selectedCount === notifications.length;
  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectedChange(next);
  };

  let lastGroup = "";

  return (
    <div className="bg-card overflow-hidden rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead className="w-12 pl-4">
              <Checkbox
                checked={allSelected}
                indeterminate={selectedCount > 0 && !allSelected}
                onCheckedChange={() =>
                  onSelectedChange(allSelected ? new Set() : new Set(notifications.map((n) => n.id)))
                }
                aria-label={t("table.selectAll", { count: notifications.length })}
              />
            </TableHead>
            <TableHead className="w-56">{t("table.type")}</TableHead>
            <TableHead className="hidden w-52 md:table-cell">{t("table.company")}</TableHead>
            <TableHead>{t("table.detail")}</TableHead>
            <TableHead className="hidden w-32 lg:table-cell">{t("table.domain")}</TableHead>
            <TableHead className="w-36">{t("table.date")}</TableHead>
            <TableHead className="w-10 pr-4">
              <span className="sr-only">{t("table.open")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {notifications.slice(0, visible).map((n) => {
            const group = dateGroup(n.date, now, locale);
            const header = group !== lastGroup;
            lastGroup = group;
            return (
              <Fragment key={n.id}>
                {header && (
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableCell
                      colSpan={7}
                      className="text-muted-foreground py-1.5 pl-4 text-xs font-semibold tracking-wide uppercase"
                    >
                      {group}
                    </TableCell>
                  </TableRow>
                )}
                <TableRow
                  data-state={selected.has(n.id) ? "selected" : undefined}
                  className={cn("cursor-pointer", !n.unread && "text-muted-foreground")}
                  onClick={() => onOpen(n)}
                >
                  <TableCell
                    className={cn("border-l-[3px] pl-[13px]", {
                      "border-l-primary": n.unread,
                      "border-l-transparent": !n.unread,
                    })}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      checked={selected.has(n.id)}
                      onCheckedChange={() => toggle(n.id)}
                      aria-label={t("table.select")}
                    />
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-2.5">
                      <EventIcon type={n.type} />
                      <span className={cn(n.unread && "text-foreground font-semibold")}>{eventLabel(n.type)}</span>
                      {n.unread && <span className="sr-only">{t("table.unread")}</span>}
                    </span>
                  </TableCell>
                  <TableCell className={cn("hidden max-w-0 truncate md:table-cell", n.unread && "text-foreground")}>
                    {companyLabel(n)}
                  </TableCell>
                  <TableCell className="max-w-0 whitespace-normal">
                    <p className={cn("line-clamp-2 text-sm", n.unread && "text-foreground")}>{n.text}</p>
                    <p className="text-muted-foreground truncate text-xs md:hidden">{companyLabel(n)}</p>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <span className="bg-muted rounded-full px-2 py-0.5 text-xs font-medium">
                      {domainLabel(n.domain)}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm whitespace-nowrap">
                    <time dateTime={n.date} title={formatFull(n.date, locale)} className="first-letter:uppercase">
                      {formatRelative(n.date, now, locale)}
                    </time>
                  </TableCell>
                  <TableCell className="pr-4">
                    <ChevronRight className="text-primary size-4" />
                  </TableCell>
                </TableRow>
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
      {notifications.length > visible && (
        <div className="flex flex-col items-center gap-1 border-t py-4">
          <Button variant="outline" onClick={onShowMore}>
            {t("table.loadMore")}
          </Button>
          <p className="text-muted-foreground text-xs">{t("table.shown", { visible, total: notifications.length })}</p>
        </div>
      )}
    </div>
  );
}
