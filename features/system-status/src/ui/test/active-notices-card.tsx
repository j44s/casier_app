"use client";

import { Eye, EyeOff, RotateCcw, Trash2 } from "lucide-react";

import { Button } from "@casier/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@casier/ui/components/card";
import { cn } from "@casier/ui/lib/utils";

import { useNoticeCopy } from "../../application/use-notice-copy";
import {
  canDismissNotice,
  isBlockingNotice,
  isIslandNotice,
  isOfflineNotice,
  type SystemNotice,
} from "../../domain/status";
import { resolveServiceLabel, STATUS_VISUAL } from "../status-style";

type ActiveNoticesCardProps = {
  allNotices: SystemNotice[];
  dismissedIds: string[];
  onDismiss: (id: string) => void;
  onRestore: () => void;
  onRemove: (id: string) => void;
};

/** Liste en direct des alertes présentes dans le store mémoire, avec gestion du masquage. */
export function ActiveNoticesCard({
  allNotices,
  dismissedIds,
  onDismiss,
  onRestore,
  onRemove,
}: ActiveNoticesCardProps) {
  const { t, getNoticeCopy } = useNoticeCopy();
  const dismissedSet = new Set(dismissedIds);
  const hasDismissed = allNotices.some((notice) => dismissedSet.has(notice.id));

  const activeIsland = allNotices.find((notice) => isIslandNotice(notice) && !dismissedSet.has(notice.id)) ?? null;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>{t("test.activeCard.title")}</CardTitle>
          <CardDescription>{t("test.activeCard.description")}</CardDescription>
        </div>
        {hasDismissed ? (
          <Button type="button" variant="outline" size="sm" onClick={onRestore}>
            <RotateCcw /> {t("test.activeCard.restore")}
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>
        {allNotices.length === 0 ? (
          <div className="text-muted-foreground rounded-lg border border-dashed px-4 py-8 text-center text-sm">
            {t("test.activeCard.empty")}
          </div>
        ) : (
          <ul className="grid gap-2.5">
            {allNotices.map((notice) => {
              const visual = STATUS_VISUAL[notice.kind];
              const Icon = visual.icon;
              const copy = getNoticeCopy(notice);
              const service = resolveServiceLabel(notice.service, t);
              const dismissed = dismissedSet.has(notice.id);
              const blocking = isBlockingNotice(notice);
              const island = isIslandNotice(notice);
              const placement = island
                ? t("test.activeCard.placementTagIsland")
                : notice.service
                  ? t("test.activeCard.placementTagHeaderBanner")
                  : t("test.activeCard.placementTagHeader");
              const queuedInIsland = island && !dismissed && activeIsland !== null && activeIsland.id !== notice.id;

              return (
                <li
                  key={notice.id}
                  className={cn("flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3", {
                    "bg-muted/40 opacity-75": dismissed,
                    "bg-background": !dismissed,
                  })}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border",
                        visual.surfaceClass,
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden />
                    </span>
                    <div className="grid min-w-0 gap-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-medium">{copy.title}</span>
                        {service ? (
                          <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-[11px] font-medium">
                            {service}
                          </span>
                        ) : null}
                        <span className="border-border text-muted-foreground rounded-full border px-2 py-0.5 text-[11px]">
                          {placement}
                        </span>
                        {blocking ? (
                          <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-400">
                            {t("test.activeCard.blocking")}
                          </span>
                        ) : null}
                        {dismissed ? (
                          <span className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]">
                            <EyeOff className="size-3" aria-hidden />
                            {t("test.activeCard.dismissed")}
                          </span>
                        ) : null}
                        {queuedInIsland ? (
                          <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-[11px]">
                            {t("test.activeCard.queued")}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-muted-foreground text-xs leading-relaxed">{copy.description}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {canDismissNotice(notice) && !dismissed ? (
                      <Button type="button" variant="ghost" size="sm" onClick={() => onDismiss(notice.id)}>
                        <Eye /> {t("actions.dismiss")}
                      </Button>
                    ) : null}
                    {!isOfflineNotice(notice) ? (
                      <Button type="button" variant="ghost" size="sm" onClick={() => onRemove(notice.id)}>
                        <Trash2 /> {t("test.activeCard.remove")}
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
