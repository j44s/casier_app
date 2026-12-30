"use client";

import { useMemo } from "react";

import {
  type Action,
  defaultPermissions,
  hasPermission,
  parsePermission,
  type Permission,
  type ServiceId,
  SERVICE_IDS,
} from "@casier/core/services";
import { createLocalStore } from "@casier/core/store";
import { useStore } from "@casier/ui/hooks/use-store";

import { useCurrentAccount } from "./profile-store";

/*
 * Permissions personnalisées, par utilisateur (maquette : enregistrées dans le navigateur).
 * Un utilisateur sans entrée garde les permissions par défaut de son rôle (voir `@casier/core/services`).
 * Les comptes de démonstration ont pour identifiant celui de leur compte (« collaborateur », « adherent »…) :
 * les permissions qu'on leur donne dans Administration s'appliquent dès qu'on se connecte avec.
 */
type Grants = Record<string, Permission[]>;

const grantsStore = createLocalStore<Grants>({
  key: "casier.access",
  initial: {},
  // Anciennes valeurs (« documents ») converties, permissions inconnues ignorées.
  parse: (stored) =>
    Object.fromEntries(
      Object.entries(stored as Record<string, string[]>).map(([id, list]) => [
        id,
        list.flatMap((p) => parsePermission(p) ?? []),
      ]),
    ),
});

/** Enregistre les permissions d'un utilisateur ; `null` revient aux permissions par défaut de son rôle. */
export function setGrants(userId: string, permissions: Permission[] | null) {
  grantsStore.set(({ [userId]: _previous, ...others }) =>
    permissions ? { ...others, [userId]: permissions } : others,
  );
}

/** Permissions personnalisées de tous les utilisateurs (absentes : celles du rôle). */
export function useGrants(): Grants {
  return useStore(grantsStore);
}

type CanTarget = ServiceId | readonly [service: ServiceId, action?: Action];
type CanResult<T extends readonly CanTarget[]> = { -readonly [K in keyof T]: boolean };

interface CanFn {
  (service: ServiceId, action?: Action): boolean;
  <const T extends readonly CanTarget[]>(checks: T): CanResult<T>;
}

/**
 * Droits du compte connecté :
 * - `can("messagerie")` : accès au service (affiché ou non) ;
 * - `can("documents", "delete")` : une action précise ;
 * - `can([["documents", "create"], ["documents", "update"], "messagerie"])` : plusieurs droits d'un coup,
 *   retournés dans le même ordre sous forme de tuple typé `[boolean, boolean, …]`.
 * Au rendu serveur, ce sont les permissions par défaut du rôle.
 */
export function useServices() {
  const account = useCurrentAccount();
  const granted = useGrants()[account.id];
  const can = useMemo<CanFn>(() => {
    const fn = (target: ServiceId | readonly CanTarget[], action?: Action) => {
      if (typeof target === "string") return hasPermission(account.role, granted, target, action);
      return target.map((entry) =>
        typeof entry === "string"
          ? hasPermission(account.role, granted, entry)
          : hasPermission(account.role, granted, entry[0], entry[1]),
      );
    };
    return fn as CanFn;
  }, [account.role, granted]);
  const services = useMemo(() => SERVICE_IDS.filter((s) => can(s)), [can]);
  const permissions = granted ?? defaultPermissions(account.role);
  return { can, services, permissions };
}
