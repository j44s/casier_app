import { useCallback, useSyncExternalStore } from "react";

import { useStore } from "@casier/ui/hooks/use-store";

import {
  DEFAULT_PREFERENCES,
  directionOf,
  type MessageriePreferences,
  type ReadingDirection,
} from "../domain/preferences";
import { preferencesStore } from "../infrastructure/messagerie-repository";

/** Préférences d'affichage de la messagerie, et fonctions pour les modifier ou revenir aux valeurs par défaut. */
export function useMessageriePreferences() {
  const preferences = useStore(preferencesStore);
  const update = useCallback(
    (patch: Partial<MessageriePreferences>) => preferencesStore.set((p) => ({ ...p, ...patch })),
    [],
  );
  const reset = useCallback(() => preferencesStore.set(DEFAULT_PREFERENCES), []);
  return { preferences, update, reset };
}

function subscribeLanguage(cb: () => void) {
  window.addEventListener("languagechange", cb);
  return () => window.removeEventListener("languagechange", cb);
}

/** Langue préférée du navigateur et son sens de lecture (« ltr » au rendu serveur). */
export function useReadingDirection(): { language: string; direction: ReadingDirection } {
  const language = useSyncExternalStore(
    subscribeLanguage,
    () => navigator.language,
    () => "fr",
  );
  return { language, direction: directionOf(language) };
}
