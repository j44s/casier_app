import {
  expireSessionNow,
  expireSessionSoon,
  formatRemaining,
  SESSION_IDLE_MINUTES,
  SESSION_TEST_TOOLS,
  SESSION_WARNING_SECONDS,
  useSessionExpiry,
} from "@casier/account/lib/session-expiry";

/**
 * Expiration de la session du compte connecté, pour la section Sécurité : temps restant avant la déconnexion
 * automatique, et deux actions de test (maquette) pour voir l'avertissement et l'écran « session expirée », proposées
 * seulement si `NEXT_PUBLIC_SESSION_TEST_TOOLS=true` (environnements de développement).
 */
export function useSessionTimeout() {
  const { status, remaining } = useSessionExpiry();
  return {
    idleMinutes: SESSION_IDLE_MINUTES,
    warningSeconds: SESSION_WARNING_SECONDS,
    status,
    /** « 9:05 », ou null avant le premier décompte. */
    remainingLabel: remaining === null ? null : formatRemaining(remaining),
    /** Afficher les actions de test (variable d'environnement, absente en production). */
    testTools: SESSION_TEST_TOOLS,
    expireNow: expireSessionNow,
    expireSoon: expireSessionSoon,
  };
}
