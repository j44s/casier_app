"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { fetchLoginOptions } from "../infrastructure/login-options-api";

const loginOptionsQuery = (identifier: string) => {
  const key = identifier.trim().toLowerCase();
  return {
    queryKey: ["login", "options", key],
    queryFn: () => fetchLoginOptions(key),
    staleTime: 5 * 60_000,
  };
};

/** Environnements et rôles proposés pour un identifiant, chargés depuis l'API. */
export function useLoginOptions(identifier: string) {
  const query = useQuery(loginOptionsQuery(identifier));
  return { ...query, environments: query.data?.environments ?? [], roles: query.data?.roles ?? [] };
}

/** Charge (ou relit en cache) les options d'un identifiant, avant d'afficher les étapes suivantes. */
export function useLoadLoginOptions() {
  const queryClient = useQueryClient();
  return useCallback((identifier: string) => queryClient.fetchQuery(loginOptionsQuery(identifier)), [queryClient]);
}
