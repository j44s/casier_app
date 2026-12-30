"use client";

import { formatRelative } from "@casier/core/dates";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { AppNotification } from "../domain/notification";
import { EventIcon } from "./event-icon";
import { useNotificationLabels } from "./use-labels";

/** Une notification (aperçu de la cloche) : icône, type, entreprise, texte, date et point « non lue ». */
export function NotificationItem({
  notification: n,
  className,
}: {
  notification: AppNotification;
  className?: string;
}) {
  const { t } = useTranslation("notifications");
  const locale = useLocale();
  const { eventLabel, companyLabel } = useNotificationLabels();
  return (
    <div className={cn("flex gap-3", className)}>
      <EventIcon type={n.type} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn("truncate text-sm", { "font-semibold": n.unread, "font-medium": !n.unread })}>
            {eventLabel(n.type)}
          </p>
          {n.unread && <span className="bg-primary size-2 shrink-0 rounded-full" aria-label={t("status.unread")} />}
        </div>
        <p className="text-muted-foreground mt-0.5 line-clamp-2 text-xs">{n.text}</p>
        <p className="text-muted-foreground/80 mt-1 text-[11px]">
          {companyLabel(n)} · {formatRelative(n.date, new Date(), locale)}
        </p>
      </div>
    </div>
  );
}
