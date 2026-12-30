"use client";

import { useCallback, useEffect, useMemo } from "react";

import { useStore } from "@casier/ui/hooks/use-store";

import {
  canDismissNotice,
  createOfflineNotice,
  pickPrimaryNotice,
  sortNotices,
  visibleNotices,
  type SystemNotice,
} from "../domain/status";
import {
  addDismissedNotice,
  clearNotices,
  dismissedStore,
  noticesStore,
  offlineStore,
  removeNotice,
  resetDismissedNotices,
  syncBrowserOffline,
  upsertNotice,
  watchNetworkStatus,
} from "../infrastructure/status-repository";

/** Publie ou met à jour une alerte système (interne au module tant qu'aucun intercepteur API ne l'appelle). */
function reportSystemNotice(notice: SystemNotice): void {
  upsertNotice(notice);
}

/** Retire une alerte système active par son identifiant. */
function clearSystemNotice(id: string): void {
  removeNotice(id);
}

/** Vide toutes les alertes système actives. */
function clearAllSystemNotices(): void {
  clearNotices();
}

/**
 * État global des alertes système pour les composants React.
 * L'état `navigator.onLine` est lu uniquement dans `useEffect` pour rester sûr lors de l'hydratation SSR.
 */
export function useSystemStatus() {
  const storedNotices = useStore(noticesStore);
  const dismissedIds = useStore(dismissedStore);
  const isOffline = useStore(offlineStore);

  useEffect(() => watchNetworkStatus(), []);

  const allNotices = useMemo(() => {
    const combined = isOffline ? [createOfflineNotice(), ...storedNotices] : storedNotices;
    return sortNotices(combined);
  }, [isOffline, storedNotices]);

  const notices = useMemo(() => visibleNotices(allNotices, dismissedIds), [allNotices, dismissedIds]);

  const primary = useMemo(() => pickPrimaryNotice(allNotices, dismissedIds), [allNotices, dismissedIds]);

  const dismiss = useCallback(
    (id: string) => {
      const target = allNotices.find((notice) => notice.id === id);
      if (target && !canDismissNotice(target)) return;
      addDismissedNotice(id);
    },
    [allNotices],
  );

  const recheckConnection = useCallback(() => {
    syncBrowserOffline();
  }, []);

  const reload = useCallback(() => {
    if (typeof window === "undefined") return;
    window.location.reload();
  }, []);

  return {
    /** Alertes triées par priorité, hors alertes masquées (sauf bloquantes). */
    notices,
    /** Toutes les alertes actives, y compris celles masquées (utile pour un panneau de détail). */
    allNotices,
    /** Identifiants actuellement masqués par l'utilisateur. */
    dismissedIds,
    /** Alerte la plus prioritaire actuellement visible. */
    primary,
    /** `true` quand le navigateur signale une perte de connexion réseau. */
    isOffline,
    /** `true` dès qu'au moins une alerte active existe (masquée ou non). */
    hasIssues: allNotices.length > 0,
    dismiss,
    restoreDismissed: resetDismissedNotices,
    report: reportSystemNotice,
    clear: clearSystemNotice,
    clearAll: clearAllSystemNotices,
    recheckConnection,
    reload,
  };
}
