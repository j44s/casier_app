import { useCallback } from "react";

import { useStore } from "@casier/ui/hooks/use-store";

import { decideConsent, type OptionalCookieCategory } from "../domain/legal";
import { consentStore } from "../infrastructure/consent-repository";

/** Consentement aux cookies du navigateur, et actions pour le modifier. */
export function useCookieConsent() {
  const consent = useStore(consentStore);
  const acceptAll = useCallback(() => consentStore.set(decideConsent({ audience: true })), []);
  const refuseAll = useCallback(() => consentStore.set(decideConsent({ audience: false })), []);
  /** Change une catégorie ; les autres gardent leur valeur (refusées si rien n'était choisi). */
  const set = useCallback(
    (category: OptionalCookieCategory, value: boolean) =>
      consentStore.set((prev) => {
        const choices: Record<OptionalCookieCategory, boolean> = { audience: prev?.audience ?? false };
        return decideConsent({ ...choices, [category]: value });
      }),
    [],
  );
  return { consent, acceptAll, refuseAll, set };
}
