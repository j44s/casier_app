"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@casier/ui/components/data-table";
import { Skeleton } from "@casier/ui/components/skeleton";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useNotifications } from "../application/use-notifications";
import { type Filters, matches } from "../domain/filters";
import type { AppNotification } from "../domain/notification";
import { NotificationSheet } from "./notification-sheet";
import { NotificationTable } from "./notification-table";
import { EMPTY_FILTERS, NotificationToolbar, useFilterChips } from "./notification-toolbar";
import { useNotificationLabels } from "./use-labels";

const PAGE_SIZE = 25;

/** Onglet « Mes notifications » : filtres, tableau avec sélection et actions groupées, détail en panneau latéral. */
export function NotificationList() {
  const { t } = useTranslation(["notifications", "common"]);
  const { searchText } = useNotificationLabels();
  const { notifications, unreadCount, ready, setUnread, remove } = useNotifications();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const set = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setVisible(PAGE_SIZE);
  };
  const chips = useFilterChips(filters, set);

  const filtered = useMemo(
    () => notifications.filter((n) => matches(n, filters, searchText)),
    [notifications, filters, searchText],
  );
  // Sélection : limitée aux notifications encore filtrées.
  const selectedIds = filtered.filter((n) => selected.has(n.id)).map((n) => n.id);

  const open = (n: AppNotification) => {
    setOpenId(n.id);
    setSheetOpen(true);
    if (n.unread) setUnread([n.id], false);
  };
  const current = notifications.find((n) => n.id === openId) ?? null;
  const index = current ? filtered.findIndex((n) => n.id === current.id) : -1;

  const bulk = (action: "read" | "unread" | "delete") => {
    const ids = selectedIds;
    if (action === "delete") remove(ids);
    else setUnread(ids, action === "unread");
    setSelected(new Set());
    const count = ids.length;
    toast.success(
      action === "delete"
        ? t("list.deleted", { count })
        : action === "read"
          ? t("list.markedRead", { count })
          : t("list.markedUnread", { count }),
    );
  };

  return (
    <>
      <div className="grid content-start gap-4">
        <NotificationToolbar
          notifications={notifications}
          filters={filters}
          chips={chips}
          onChange={set}
          resultCount={filtered.length}
          unreadCount={unreadCount}
          selectedCount={selectedIds.length}
          onBulk={bulk}
          onClearSelection={() => setSelected(new Set())}
          onMarkAllRead={() => {
            setUnread(
              notifications.filter((n) => n.unread).map((n) => n.id),
              false,
            );
            toast.success(t("list.allRead"));
          }}
        />

        {/* Les notifications n'existent que dans le navigateur : squelette pendant le rendu serveur. */}
        {!ready ? (
          <Skeleton className="h-96 rounded-xl" />
        ) : filtered.length ? (
          <NotificationTable
            notifications={filtered}
            visible={visible}
            onShowMore={() => setVisible((v) => v + PAGE_SIZE)}
            selected={selected}
            onSelectedChange={setSelected}
            onOpen={open}
          />
        ) : (
          <EmptyState
            title={notifications.length ? t("list.noMatch") : t("list.empty")}
            onReset={chips.length > 0 ? () => set(EMPTY_FILTERS) : undefined}
          />
        )}
      </div>

      <NotificationSheet
        notification={current}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onPrevious={index > 0 ? () => open(filtered[index - 1]!) : undefined}
        onNext={index >= 0 && index < filtered.length - 1 ? () => open(filtered[index + 1]!) : undefined}
        onToggleUnread={(n) => {
          setUnread([n.id], !n.unread);
          if (!n.unread) setSheetOpen(false);
        }}
        onRemove={(n) => {
          remove([n.id]);
          setSheetOpen(false);
          toast.success(t("list.removed"));
        }}
      />
    </>
  );
}
