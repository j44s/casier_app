"use client";

import { Bell, EllipsisVertical, Search, Settings2, Upload } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type * as React from "react";
import { useEffect, useState } from "react";

import { spaceForPath } from "@/components/shell/app-sidebar";
import { useServices } from "@casier/account/lib/access-store";
import { useProfile } from "@casier/account/lib/profile-store";
import { hasUserSpace } from "@casier/core/roles";
import type { ServiceId } from "@casier/core/services";
import { NotificationItem } from "@casier/notifications/ui/notification-item";
import { SearchDialog } from "@casier/documents/ui/search-dialog";
import { UploadDialog } from "@casier/documents/ui/upload-dialog";
import { Button } from "@casier/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@casier/ui/components/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@casier/ui/components/tooltip";
import { useNotifications } from "@casier/notifications/application/use-notifications";
import { cn } from "@casier/ui/lib/utils";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

const NOTIFICATIONS_HREF = "/notifications";

type Action = { id: string; label: string; icon: LucideIcon };

/** Actions de l'espace entreprise, chacune liée à un service (masquée sans droit d'accès). */
const OTHER_ACTIONS: { id: "search" | "upload"; icon: LucideIcon; service: ServiceId }[] = [
  { id: "search", icon: Search, service: "recherche" },
  { id: "upload", icon: Upload, service: "depot" },
];

function Badge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cn(
        "bg-primary text-primary-foreground grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] leading-none font-semibold tabular-nums",
        className,
      )}
    >
      {count}
    </span>
  );
}

/** Bouton de la barre : icône + texte en grand écran, icône seule (texte en infobulle) en dessous. */
function ActionButton({
  id: _id,
  label,
  icon: Icon,
  badge,
  ...props
}: Action & { badge?: number } & React.ComponentProps<typeof Button>) {
  const { t } = useTranslation(["shell", "common"]);
  return (
    <Button
      variant="ghost"
      className="relative size-9 px-0 lg:w-auto lg:px-2.5"
      aria-label={badge ? t("actions.withUnread", { label, count: badge }) : label}
      {...props}
    >
      <Icon />
      <span className="hidden lg:inline">{label}</span>
      {badge ? (
        <>
          {/* Pastille sur l'icône quand le texte est masqué, compteur à côté sinon. */}
          <Badge count={badge} className="absolute top-0.5 right-0.5 lg:hidden" />
          <Badge count={badge} className="hidden lg:grid" />
        </>
      ) : null}
    </Button>
  );
}

/** Nombre de notifications affichées dans l'aperçu de la cloche. */
const PREVIEW_COUNT = 6;

function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const { notifications, unreadCount, setUnread } = useNotifications();
  const { t } = useTranslation(["shell", "common"]);
  const label = t("actions.notifications");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <PopoverTrigger
          render={
            <TooltipTrigger
              render={<ActionButton id="notifications" label={label} icon={Bell} badge={unreadCount} />}
            />
          }
        />
        <TooltipContent side="bottom" className="lg:hidden" hidden={open}>
          {label}
        </TooltipContent>
      </Tooltip>

      <PopoverContent side="bottom" align="end" sideOffset={8} className="w-96 max-w-[calc(100vw-1rem)] gap-0 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="flex items-center gap-1 font-semibold">
            {label}
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={t("actions.notificationPreferences")}
              title={t("actions.notificationPreferences")}
              nativeButton={false}
              render={
                <Link
                  href={`${NOTIFICATIONS_HREF}#preferences`}
                  onClick={() => {
                    setOpen(false);
                    // Déjà sur la page : la navigation Next ne déclenche pas « hashchange », on le signale.
                    setTimeout(() => window.dispatchEvent(new HashChangeEvent("hashchange")), 0);
                  }}
                />
              }
            >
              <Settings2 />
            </Button>
          </p>
          {unreadCount > 0 && (
            <Button
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs"
              onClick={() =>
                setUnread(
                  notifications.filter((n) => n.unread).map((n) => n.id),
                  false,
                )
              }
            >
              {t("actions.markAllRead", { count: unreadCount })}
            </Button>
          )}
        </div>
        <ul className="max-h-[min(24rem,60dvh)] divide-y overflow-y-auto">
          {notifications.slice(0, PREVIEW_COUNT).map((n) => (
            <li key={n.id} className={cn("px-4 py-3", n.unread && "bg-primary/[0.03]")}>
              <NotificationItem notification={n} />
            </li>
          ))}
        </ul>
        <div className="border-t p-2">
          <Button
            variant="ghost"
            className="w-full"
            nativeButton={false}
            render={<Link href={NOTIFICATIONS_HREF} onClick={() => setOpen(false)} />}
          >
            {t("actions.seeAllNotifications")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Actions de la barre d'application, à gauche de l'avatar :
 * - grand écran (lg+) : icône + texte ;
 * - écran moyen (md → lg) : icône seule, texte en infobulle ;
 * - petit écran (< md) : regroupées dans un menu.
 * Dans l'espace utilisateur, seules les notifications restent. Sans espace utilisateur (invité) : pas de
 * notifications, leur page et leurs préférences en font partie.
 */
export function AppActions() {
  // Rechercher et Déposer concernent les documents : seulement dans l'espace entreprise.
  const { t } = useTranslation(["shell", "common"]);
  const pathname = usePathname();
  const inEnterprise = spaceForPath(pathname).id === "entreprise";
  const { can } = useServices();
  const canSearch = inEnterprise && can("recherche");
  const actions: Action[] = inEnterprise
    ? OTHER_ACTIONS.filter((a) => can(a.service)).map(({ id, icon }) => ({ id, icon, label: t(`actions.${id}`) }))
    : [];
  const [searchOpen, setSearchOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const { unreadCount: unread } = useNotifications();
  const { profile } = useProfile();
  const notifications = hasUserSpace(profile.role);
  const unreadCount = notifications ? unread : 0;

  const onAction = (id: string) => {
    if (id === "search") setSearchOpen(true);
    if (id === "upload") setUploadOpen(true);
  };

  // Raccourci ⌘K / Ctrl+K pour ouvrir la recherche (espace entreprise, avec le service « Recherche »).
  useEffect(() => {
    if (!canSearch) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canSearch]);

  return (
    <>
      <div className="hidden items-center gap-1 md:flex">
        {notifications && <NotificationsPopover />}
        {actions.map((action) => (
          <Tooltip key={action.id}>
            <TooltipTrigger render={<ActionButton {...action} onClick={() => onAction(action.id)} />} />
            <TooltipContent side="bottom" className="lg:hidden">
              {action.label}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>

      {(notifications || actions.length > 0) && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon" className="relative md:hidden" aria-label={t("actions.more")} />
            }
          >
            <EllipsisVertical />
            {unreadCount > 0 && <span className="bg-primary absolute top-1.5 right-1.5 size-2 rounded-full" />}
          </DropdownMenuTrigger>
          <DropdownMenuContent side="bottom" align="end" sideOffset={8} className="w-52 min-w-52">
            {notifications && (
              <DropdownMenuItem render={<Link href={NOTIFICATIONS_HREF} />}>
                <Bell /> {t("actions.notifications")}
                {unreadCount > 0 && <Badge count={unreadCount} className="ml-auto" />}
              </DropdownMenuItem>
            )}
            {actions.map(({ id, label, icon: Icon }) => (
              <DropdownMenuItem key={id} onClick={() => onAction(id)}>
                <Icon /> {label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
    </>
  );
}
