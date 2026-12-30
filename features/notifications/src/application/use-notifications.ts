import { useCallback, useMemo, useSyncExternalStore } from "react";

import { useServices } from "@casier/account/lib/access-store";
import { useStore } from "@casier/ui/hooks/use-store";

import { type AppNotification, applyOverrides, eventAllowed, withOverride } from "../domain/notification";
import { overridesStore, receivedNotifications } from "../infrastructure/notifications-repository";
import { useNotificationPreferences } from "./use-notification-preferences";

const EMPTY: AppNotification[] = [];
const noopSubscribe = () => () => {};

/**
 * Notifications visibles (plus récentes d'abord, selon les préférences), nombre de non lues et actions.
 * `ready` est faux pendant le rendu serveur et l'hydratation : les notifications n'existent que dans le navigateur
 * (liste vide jusque-là, sans écart d'hydratation).
 */
export function useNotifications() {
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const overrides = useStore(overridesStore);
  const all = useMemo(() => (ready ? applyOverrides(receivedNotifications(), overrides) : EMPTY), [ready, overrides]);
  // Préférences : seuls les types activés « Dans l'application » et les entreprises suivies sont affichés.
  const { preferences } = useNotificationPreferences();
  // Services : les notifications d'un service inaccessible ne sont pas affichées.
  const { can } = useServices();
  const notifications = useMemo(
    () =>
      all.filter(
        (n) =>
          eventAllowed(n.type, can) &&
          preferences.channels[n.type].app &&
          (n.companyId === null || preferences.companies.includes(n.companyId)),
      ),
    [all, preferences, can],
  );
  const setUnread = useCallback(
    (ids: Iterable<string>, unread: boolean) => overridesStore.set((o) => withOverride(o, ids, { unread })),
    [],
  );
  const remove = useCallback(
    (ids: Iterable<string>) => overridesStore.set((o) => withOverride(o, ids, { deleted: true })),
    [],
  );
  const unreadCount = notifications.filter((n) => n.unread).length;
  return { notifications, unreadCount, ready, setUnread, remove };
}
