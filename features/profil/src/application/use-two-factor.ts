import { useCallback } from "react";

import { useCurrentAccount } from "@casier/account/lib/profile-store";
import { useStore } from "@casier/ui/hooks/use-store";

import type { TwoFactorMethod } from "../domain/two-factor";
import { twoFactorOf } from "../infrastructure/two-factor-repository";

/** État 2FA du compte connecté (`null` si désactivée), et actions. */
export function useTwoFactor() {
  const account = useCurrentAccount();
  const store = twoFactorOf(account.id);
  const state = useStore(store);
  const enable = useCallback(
    (method: TwoFactorMethod, backupCodes: string[]) =>
      store.set({ method, enabledAt: new Date().toISOString(), backupCodes }),
    [store],
  );
  // Désactiver efface la clé (rien d'enregistré), comme avant.
  const disable = useCallback(() => store.reset(), [store]);
  const setBackupCodes = useCallback(
    (backupCodes: string[]) => {
      const current = store.get();
      if (current) store.set({ ...current, backupCodes });
    },
    [store],
  );
  return { state, enable, disable, setBackupCodes };
}
