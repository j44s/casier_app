/*
 * Persistance des alertes système (ADR 0003).
 * Maquette : stores en mémoire. Pour une vraie API, alimenter `noticesStore` depuis un polling `GET /api/status`
 * ou un flux SSE sans modifier le domaine ni les composants.
 */
import { createMemoryStore } from "@casier/core/store";

import type { SystemNotice } from "../domain/status";

/** Alertes système actives (hors détection réseau navigateur, gérée par `offlineStore`). */
export const noticesStore = createMemoryStore<SystemNotice[]>([]);

/** Identifiants d'alertes masquées par l'utilisateur pour la session courante. */
export const dismissedStore = createMemoryStore<string[]>([]);

/** État hors ligne réel du navigateur (Wi-Fi / réseau de l'ordinateur). Toujours `false` au SSR. */
export const offlineStore = createMemoryStore<boolean>(false);

type NetworkInformationLike = EventTarget & {
  type?: string;
};

type NavigatorWithConnection = Navigator & {
  connection?: NetworkInformationLike;
  mozConnection?: NetworkInformationLike;
  webkitConnection?: NetworkInformationLike;
};

const getConnection = (): NetworkInformationLike | null => {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as NavigatorWithConnection;
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
};

/** Relit immédiatement l'état réseau du navigateur (`navigator.onLine` + Network Information API). */
export function syncBrowserOffline(): boolean {
  if (typeof window === "undefined") return false;
  const connection = getConnection();
  const offline = !window.navigator.onLine || connection?.type === "none";
  if (offlineStore.get() !== offline) offlineStore.set(offline);
  return offline;
}

/** Intervalle de vérification passive de l'état réseau du navigateur (ms), sans requête réseau. */
const NETWORK_POLL_INTERVAL_MS = 3_000;

let networkWatchers = 0;
let stopNetworkListeners: (() => void) | null = null;

/**
 * Abonne un seul jeu global d'écouteurs réseau (compteur de références) pour tous les composants :
 * `online`, `offline`, `focus`, `visibilitychange` (retour d'onglet / sortie de veille macOS),
 * `connection.change` (coupure Wi-Fi / changement d'interface quand le navigateur l'expose)
 * et vérification passive périodique (`NETWORK_POLL_INTERVAL_MS`) si le navigateur change d'état sans événement.
 */
export function watchNetworkStatus(): () => void {
  if (typeof window === "undefined") return () => {};
  networkWatchers += 1;

  if (!stopNetworkListeners) {
    const sync = () => {
      syncBrowserOffline();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") sync();
    };
    const connection = getConnection();

    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", onVisibilityChange);
    connection?.addEventListener("change", sync);
    const intervalId = window.setInterval(sync, NETWORK_POLL_INTERVAL_MS);

    stopNetworkListeners = () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      connection?.removeEventListener("change", sync);
      window.clearInterval(intervalId);
      stopNetworkListeners = null;
    };
  }

  return () => {
    networkWatchers = Math.max(0, networkWatchers - 1);
    if (networkWatchers === 0) stopNetworkListeners?.();
  };
}

/** Ajoute ou met à jour une alerte (clé : `notice.id`). */
export function upsertNotice(notice: SystemNotice): void {
  noticesStore.set((prev) => {
    const index = prev.findIndex((item) => item.id === notice.id);
    if (index === -1) return [...prev, notice];
    const next = [...prev];
    next[index] = notice;
    return next;
  });
}

/** Supprime une alerte active et oublie son éventuel masquage. */
export function removeNotice(id: string): void {
  noticesStore.set((prev) => prev.filter((item) => item.id !== id));
  dismissedStore.set((prev) => prev.filter((item) => item !== id));
}

/** Vide toutes les alertes actives et les masquages associés. */
export function clearNotices(): void {
  noticesStore.reset();
  dismissedStore.reset();
}

/** Marque une alerte comme masquée (sans doublon). */
export function addDismissedNotice(id: string): void {
  dismissedStore.set((prev) => (prev.includes(id) ? prev : [...prev, id]));
}

/** Réaffiche toutes les alertes précédemment masquées. */
export function resetDismissedNotices(): void {
  dismissedStore.reset();
}
