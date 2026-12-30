"use client";

import { CheckCircle2, X } from "lucide-react";

import { Button } from "@casier/ui/components/button";
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@casier/ui/components/popover";
import { cn } from "@casier/ui/lib/utils";

import { useNoticeCopy } from "../application/use-notice-copy";
import { useSystemStatus } from "../application/use-system-status";
import { canDismissNotice, isIslandNotice } from "../domain/status";
import { resolveServiceLabel, STATUS_VISUAL } from "./status-style";

/**
 * Option D — Pastille discrète dans la barre d'application + popover de détail.
 * Visible dès qu'un incident/dégradation de service est actif, ou qu'une alerte globale a été masquée.
 */
export function SystemStatusHeaderBadge() {
  const { allNotices, dismissedIds, dismiss, restoreDismissed, recheckConnection, reload } = useSystemStatus();
  const { t, getNoticeCopy } = useNoticeCopy();

  const hasNonIsland = allNotices.some((notice) => !isIslandNotice(notice));
  const hasDismissedIsland = allNotices.some((notice) => isIslandNotice(notice) && dismissedIds.includes(notice.id));

  if (!hasNonIsland && !hasDismissedIsland) return null;

  const badgeNotice = allNotices.find((notice) => !isIslandNotice(notice)) ?? allNotices[0];
  if (!badgeNotice) return null;

  const visual = STATUS_VISUAL[badgeNotice.kind];
  const BadgeIcon = visual.icon;
  const badgeCopy = getNoticeCopy(badgeNotice);
  const dismissedSet = new Set(dismissedIds);
  const hasHidden = allNotices.some((notice) => dismissedSet.has(notice.id));

  return (
    <Popover>
      <PopoverTrigger
        aria-label={t("summary.statusButtonLabel")}
        className={cn(
          "focus-visible:ring-ring/50 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] sm:px-2.5",
          visual.surfaceClass,
        )}
      >
        <BadgeIcon className="size-3.5 shrink-0" aria-hidden />
        <span className="hidden whitespace-nowrap sm:inline">{badgeCopy.label}</span>
        {allNotices.length > 1 ? (
          <span className="rounded-full bg-current/15 px-1.5 text-[10px] leading-4 font-semibold tabular-nums">
            {allNotices.length}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[min(340px,calc(100vw-1.5rem))] gap-3 p-3.5">
        <PopoverHeader className="flex-row items-center justify-between gap-2">
          <PopoverTitle className="text-sm font-semibold">{t("summary.servicesTitle")}</PopoverTitle>
          <span className="text-muted-foreground text-xs">{t("summary.issueCount", { count: allNotices.length })}</span>
        </PopoverHeader>

        <ul className="grid gap-2">
          {allNotices.map((notice) => {
            const itemVisual = STATUS_VISUAL[notice.kind];
            const ItemIcon = itemVisual.icon;
            const copy = getNoticeCopy(notice);
            const service = resolveServiceLabel(notice.service, t);
            const dismissed = dismissedSet.has(notice.id);
            const dismissible = canDismissNotice(notice) && !dismissed;
            const runAction = notice.action === "reload" ? reload : recheckConnection;

            return (
              <li
                key={notice.id}
                className={cn("grid gap-1.5 rounded-lg border p-2.5", {
                  "bg-muted/40 opacity-75": dismissed,
                  "bg-background": !dismissed,
                })}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={cn("size-2 shrink-0 rounded-full", itemVisual.dotClass)} aria-hidden />
                    <ItemIcon className="text-muted-foreground size-3.5 shrink-0" aria-hidden />
                    <span className="truncate text-xs font-semibold">{service ?? copy.label}</span>
                  </div>
                  {dismissible ? (
                    <button
                      type="button"
                      onClick={() => dismiss(notice.id)}
                      aria-label={t("actions.dismiss")}
                      className="text-muted-foreground hover:bg-muted hover:text-foreground -mt-0.5 -mr-1 grid size-5 shrink-0 place-items-center rounded transition-colors"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  ) : null}
                </div>
                <p className="text-xs font-medium">{copy.title}</p>
                <p className="text-muted-foreground text-xs leading-relaxed">{copy.description}</p>
                {copy.actionLabel ? (
                  <div className="pt-0.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 px-2.5 text-xs"
                      onClick={runAction}
                    >
                      {copy.actionLabel}
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between gap-2 border-t pt-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
            <span>{t("summary.otherServicesOperational")}</span>
          </span>
          {hasHidden ? (
            <button
              type="button"
              onClick={restoreDismissed}
              className="text-foreground shrink-0 font-medium underline-offset-2 hover:underline"
            >
              {t("actions.showAll")}
            </button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
