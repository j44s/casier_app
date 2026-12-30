"use client";

import { ChevronDown, ChevronUp, FolderOpen, Landmark, Mail, MailOpen, Trash2 } from "lucide-react";
import Link from "next/link";

import { formatFull } from "@casier/core/dates";
import { Button } from "@casier/ui/components/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@casier/ui/components/sheet";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { type AppNotification, BANK_TYPES, DOCUMENT_TYPES } from "../domain/notification";
import { EventIcon } from "./event-icon";
import { useNotificationLabels } from "./use-labels";

/** Détail d'une notification, en panneau latéral : navigation précédente / suivante, lu / non lu, suppression. */
export function NotificationSheet({
  notification: current,
  open,
  onOpenChange,
  onPrevious,
  onNext,
  onToggleUnread,
  onRemove,
}: {
  notification: AppNotification | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Absents en début / fin de liste (boutons désactivés). */
  onPrevious?: () => void;
  onNext?: () => void;
  onToggleUnread: (n: AppNotification) => void;
  onRemove: (n: AppNotification) => void;
}) {
  const { t } = useTranslation(["notifications", "common"]);
  const locale = useLocale();
  const { eventLabel, domainLabel, companyLabel } = useNotificationLabels();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        {current && (
          <>
            <SheetHeader className="border-b px-6 py-5 pr-12">
              <div className="flex items-center gap-3">
                <EventIcon type={current.type} className="size-10 [&_svg]:size-5" />
                <div className="min-w-0">
                  <SheetTitle className="text-lg font-semibold">{eventLabel(current.type)}</SheetTitle>
                  <SheetDescription className="first-letter:uppercase">
                    {formatFull(current.date, locale)}
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>
            <div className="grid flex-1 content-start gap-5 overflow-y-auto px-6 py-6">
              <p className="leading-relaxed">{current.text}</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                <dt className="text-muted-foreground">{t("sheet.company")}</dt>
                <dd>{companyLabel(current)}</dd>
                <dt className="text-muted-foreground">{t("sheet.domain")}</dt>
                <dd>{domainLabel(current.domain)}</dd>
                <dt className="text-muted-foreground">{t("sheet.status")}</dt>
                <dd>{current.unread ? t("status.unread") : t("status.read")}</dd>
              </dl>
              {DOCUMENT_TYPES.has(current.type) && (
                <Button className="w-fit" nativeButton={false} render={<Link href="/documents" />}>
                  <FolderOpen /> {t("sheet.openInFiles")}
                </Button>
              )}
              {BANK_TYPES.has(current.type) && (
                <Button className="w-fit" nativeButton={false} render={<Link href="/banque" />}>
                  <Landmark /> {t("sheet.openBank")}
                </Button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-6 py-4">
              <div className="flex gap-1">
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={t("sheet.previous")}
                  disabled={!onPrevious}
                  onClick={onPrevious}
                >
                  <ChevronUp />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={t("sheet.next")}
                  disabled={!onNext}
                  onClick={onNext}
                >
                  <ChevronDown />
                </Button>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => onToggleUnread(current)}>
                  {current.unread ? <MailOpen /> : <Mail />}
                  {current.unread ? t("toolbar.markRead") : t("toolbar.markUnread")}
                </Button>
                <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onRemove(current)}>
                  <Trash2 /> {t("common:actions.delete")}
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
