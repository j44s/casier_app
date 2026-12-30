import { useMemo, useSyncExternalStore } from "react";

import type { Dashboard } from "../domain/dashboard";
import { dashboardFor } from "../infrastructure/demo-data";

const subscribe = () => () => {};

/**
 * Tableau de bord d'une entreprise. `null` côté serveur et pendant l'hydratation : les mois et les dates sont
 * relatifs au jour, ils ne sont calculés que dans le navigateur.
 */
export function useDashboard(companyId: string): Dashboard | null {
  const inBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return useMemo(() => (inBrowser ? dashboardFor(companyId) : null), [inBrowser, companyId]);
}
