import { useState } from "react";

import type { ActiveSession } from "../domain/profile";
import { DEMO_SESSIONS } from "../infrastructure/demo-data";

/** Sessions actives du compte (simulation : la déconnexion ne dure que jusqu'au rechargement de la page). */
export function useActiveSessions() {
  const [sessions, setSessions] = useState<ActiveSession[]>(DEMO_SESSIONS);
  return {
    sessions,
    signOut: (id: string) => setSessions((list) => list.filter((s) => s.id !== id)),
    signOutOthers: () => setSessions((list) => list.filter((s) => s.current)),
  };
}
