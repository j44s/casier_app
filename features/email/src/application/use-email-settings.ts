import { useCallback } from "react";

import { useStore } from "@casier/ui/hooks/use-store";

import { DEFAULT_SETTINGS, type EmailSettings } from "../domain/settings";
import { settingsStore } from "../infrastructure/email-repository";

/** Réglages des e-mails, et fonctions pour les modifier ou remettre certaines valeurs par défaut. */
export function useEmailSettings() {
  const settings = useStore(settingsStore);
  const update = useCallback(
    (patch: Partial<EmailSettings> | ((s: EmailSettings) => Partial<EmailSettings>)) =>
      settingsStore.set((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) })),
    [],
  );
  const reset = useCallback(
    (keys: (keyof EmailSettings)[]) =>
      settingsStore.set((s) => ({ ...s, ...Object.fromEntries(keys.map((k) => [k, DEFAULT_SETTINGS[k]])) })),
    [],
  );
  return { settings, update, reset };
}
