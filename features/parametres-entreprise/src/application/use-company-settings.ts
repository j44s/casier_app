import { useCallback } from "react";

import { useStore } from "@casier/ui/hooks/use-store";

import type { CompanySettings } from "../domain/company";
import { newPrinterToken, settingsOf } from "../infrastructure/company-repository";

/** Paramètres de l'entreprise ; `null` côté serveur (rendu sans données, puis hydratation). */
export function useCompanySettings(companyId: string) {
  const store = settingsOf(companyId);
  const settings = useStore(store);
  const update = useCallback(
    (fn: (s: CompanySettings) => CompanySettings) => store.set((s) => (s ? fn(s) : s)),
    [store],
  );
  return { settings, update, newToken: newPrinterToken };
}
