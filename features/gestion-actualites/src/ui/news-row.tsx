"use client";

import { Check, Pencil, Trash2 } from "lucide-react";

import { today } from "@casier/core/dates";
import { conditionsSummary, formatNewsDate, isNewsVisible, type NewsItem } from "@casier/actualites/domain/news";
import { NewsIllustration } from "@casier/actualites/ui/news-card";
import { Button } from "@casier/ui/components/button";
import { TableCell, TableRow } from "@casier/ui/components/table";
import { StatusBadge } from "@casier/ui/custom/status-badge";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useActivityLabels } from "./activity-picker";

/** Ligne du tableau des actualités : illustration, état de publication, titre, ciblage et actions. */
export function NewsRow({
  news: n,
  onEdit,
  onDelete,
  onTogglePublished,
}: {
  news: NewsItem;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePublished: () => void;
}) {
  const { t } = useTranslation(["gestion-actualites", "actualites", "common"]);
  const activityLabels = useActivityLabels();
  const locale = useLocale();
  const published = n.published !== false;
  const scheduled = published && !isNewsVisible(n, today());
  const activities = n.activities ?? [];
  const conditions = conditionsSummary(n.conditions, t("actualites:conditions.payrollEngagement"));
  return (
    <TableRow className="cursor-pointer" onClick={onEdit}>
      <TableCell className="py-2 pl-4">
        <NewsIllustration hue={n.hue} imageUrl={n.imageUrl} compact className="w-20 rounded-md border" />
      </TableCell>
      <TableCell>
        <div className="grid gap-1">
          <time className="tabular-nums">{formatNewsDate(n.date, locale)}</time>
          <StatusBadge tone={!published ? "neutral" : scheduled ? "warning" : "success"}>
            {!published ? t("row.unpublished") : scheduled ? t("row.scheduled") : t("row.published")}
          </StatusBadge>
        </div>
      </TableCell>
      <TableCell className="max-w-0">
        <p className="truncate font-medium">{n.title}</p>
        <p className="text-muted-foreground truncate text-sm">{n.excerpt}</p>
      </TableCell>
      <TableCell className="hidden lg:table-cell">
        {activities.length ? (
          <span className="flex items-center gap-1" title={activities.map(activityLabels.label).join("\n")}>
            <StatusBadge tone="primary">{activityLabels.short(activities[0])}</StatusBadge>
            {activities.length > 1 && <span className="text-muted-foreground text-xs">+{activities.length - 1}</span>}
          </span>
        ) : (
          <span className="text-muted-foreground text-sm">{t("row.allActivities")}</span>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground hidden max-w-0 truncate text-sm xl:table-cell">
        <span title={conditions.join(" · ")}>{conditions.length ? conditions.join(" · ") : t("row.allClients")}</span>
      </TableCell>
      <TableCell className="pr-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-pressed={published}
            aria-label={published ? t("row.unpublish", { title: n.title }) : t("row.publish", { title: n.title })}
            title={published ? t("toasts.publishedOn") : t("toasts.publishedOff")}
            onClick={onTogglePublished}
            className={cn({
              "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-400": published,
              "text-muted-foreground": !published,
            })}
          >
            <Check />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={t("row.edit", { title: n.title })} onClick={onEdit}>
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("row.delete", { title: n.title })}
            className="text-muted-foreground hover:text-destructive"
            onClick={onDelete}
          >
            <Trash2 />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
