/*
 * Persistance des notifications (maquette) : tout est enregistré dans le navigateur.
 * Seul fichier à remplacer pour brancher une vraie API (voir README, « Migration ») : les hooks de application/ ne
 * connaissent que l'interface Store et les fonctions ci-dessous.
 */
import { createLocalStore } from "@casier/core/store";

import type { AppNotification, Overrides } from "../domain/notification";
import { DEFAULT_PREFERENCES, type NotificationPreferences, parsePreferences } from "../domain/preferences";
import { generateNotifications } from "./demo-data";

/** État lu / non lu et suppressions, par identifiant de notification (seuls les changements sont enregistrés). */
export const overridesStore = createLocalStore<Overrides>({ key: "casier.notifications", initial: {} });

/** Préférences, complétées par les valeurs par défaut (nouveaux types ajoutés depuis). */
export const preferencesStore = createLocalStore<NotificationPreferences>({
  key: "casier.notification-preferences",
  initial: DEFAULT_PREFERENCES,
  parse: parsePreferences,
});

let demo: AppNotification[] | null = null;

/**
 * Notifications reçues, de la plus récente à la plus ancienne. Générées au premier appel, dans le navigateur
 * seulement (dates relatives à l'heure du navigateur), puis identiques jusqu'au rechargement de la page.
 */
export const receivedNotifications = (): AppNotification[] => (demo ??= generateNotifications());
