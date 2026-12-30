import { useCallback } from "react";

import { useStore } from "@casier/ui/hooks/use-store";

import type { NotificationPreferences } from "../domain/preferences";
import { preferencesStore } from "../infrastructure/notifications-repository";

/** Préférences de notification enregistrées, et fonction pour les remplacer. */
export function useNotificationPreferences() {
  const preferences = useStore(preferencesStore);
  const save = useCallback((p: NotificationPreferences) => preferencesStore.set(p), []);
  return { preferences, save };
}
