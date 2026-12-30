"use client";

import { useServices } from "@casier/account/lib/access-store";
import type { Rights, ServiceId } from "@casier/core/services";

/** Services de l'écran Ventes : un par module (devis, factures) ; « ventes » ouvre l'écran et ses clients. */
export type SalesService = Extract<ServiceId, "ventes" | "devis" | "factures">;

/** Droits d'un service de l'écran Ventes, passés au module qui l'affiche (ADR 0001). */
export function useSalesRights(service: SalesService): Rights {
  const { can } = useServices();
  const [read, create, update, del] = can([
    [service, "read"],
    [service, "create"],
    [service, "update"],
    [service, "delete"],
  ]);
  return { read, create, update, delete: del };
}
