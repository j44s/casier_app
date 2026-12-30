import { useCallback, useMemo } from "react";

import { useStore } from "@casier/ui/hooks/use-store";

import {
  attemptsLeft,
  type LockReason,
  MAX_ATTEMPTS,
  type VaultSecurityState,
  type VerifyResult,
} from "../domain/security";
import { attemptsOf, checkCode, saveCode, sessionOf } from "../infrastructure/security-repository";

/**
 * Code de sécurité et session du trousseau d'un compte. `state` vaut `null` tant que le navigateur n'a pas été lu.
 */
export function useVaultSecurity(accountId: string) {
  const sessionStore = sessionOf(accountId);
  const attemptsStore = attemptsOf(accountId);
  const session = useStore(sessionStore);
  const used = useStore(attemptsStore);
  const state = useMemo<VaultSecurityState | null>(
    () => session && { ...session, attemptsLeft: attemptsLeft(used) },
    [session, used],
  );

  const startSession = useCallback(
    () => sessionStore.set({ activeAt: Date.now(), lockReason: "start" }),
    [sessionStore],
  );

  /** Enregistre un nouveau code, remet les essais à zéro et ouvre la session. */
  const setCode = useCallback(
    async (code: string) => {
      await saveCode(accountId, code);
      attemptsStore.reset();
      startSession();
    },
    [accountId, attemptsStore, startSession],
  );

  /** Vérifie le code saisi : ouvre la session, ou décompte un essai. */
  const verify = useCallback(
    async (code: string): Promise<VerifyResult> => {
      const failed = attemptsStore.get();
      if (failed >= MAX_ATTEMPTS) return "blocked";
      if (await checkCode(accountId, code)) {
        attemptsStore.reset();
        startSession();
        return "ok";
      }
      attemptsStore.set(failed + 1);
      return failed + 1 >= MAX_ATTEMPTS ? "blocked" : "wrong";
    },
    [accountId, attemptsStore, startSession],
  );

  /** Activité de l'utilisateur : repousse le verrouillage automatique. */
  const touch = useCallback(() => {
    const current = sessionStore.get();
    if (current?.activeAt) sessionStore.set({ ...current, activeAt: Date.now() });
  }, [sessionStore]);

  const lock = useCallback(
    (reason: LockReason) => sessionStore.set({ activeAt: null, lockReason: reason }),
    [sessionStore],
  );

  /** Relit l'état (expiration de la session vérifiée à chaque lecture). */
  const refresh = useCallback(() => sessionStore.refresh(), [sessionStore]);

  return { state, setCode, verify, touch, lock, refresh };
}
