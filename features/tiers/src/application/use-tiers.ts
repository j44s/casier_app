"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { useCurrentCompany } from "@casier/account/lib/current-company";

import { hasRole, type Tier, type TierDraft, type TierRole } from "../domain/tier";
import { tiersApi } from "../infrastructure/tiers-api";

const tiersKey = (companyId: string) => ["tiers", companyId] as const;

/**
 * Tiers de l'entreprise ouverte (clients et fournisseurs, `/api/tiers`).
 * Si `role` est fourni, `tiers` ne contient que les tiers ayant ce rôle ; `allTiers` et `byId` exposent toujours
 * l'ensemble du référentiel (ex. pour numéroter ou retrouver un tiers supprimé/modifié).
 */
export function useTiers(role?: TierRole) {
  const company = useCurrentCompany();
  const qc = useQueryClient();
  const key = tiersKey(company.id);

  const query = useQuery({
    queryKey: key,
    queryFn: tiersApi.list,
  });

  const allTiers = useMemo(() => query.data ?? [], [query.data]);
  const tiers = useMemo(() => (role ? allTiers.filter((t) => hasRole(t, role)) : allTiers), [allTiers, role]);
  const byId = useMemo(() => new Map(allTiers.map((t) => [t.id, t])), [allTiers]);

  const addMutation = useMutation({
    mutationFn: ({ draft, id }: { draft: TierDraft; id?: string }) => tiersApi.create(draft, id),
    onSuccess: (created) => {
      qc.setQueryData<Tier[]>(key, (prev = []) =>
        prev.some((t) => t.id === created.id)
          ? prev.map((t) => (t.id === created.id ? created : t))
          : [...prev, created].sort((a, b) => a.name.localeCompare(b.name, "fr")),
      );
      void qc.invalidateQueries({ queryKey: key });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, draft }: { id: string; draft: TierDraft }) => tiersApi.update(id, draft),
    onSuccess: (updated) => {
      qc.setQueryData<Tier[]>(key, (prev = []) =>
        prev.map((t) => (t.id === updated.id ? updated : t)).sort((a, b) => a.name.localeCompare(b.name, "fr")),
      );
      void qc.invalidateQueries({ queryKey: key });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => tiersApi.remove(id),
    onSuccess: (_res, id) => {
      qc.setQueryData<Tier[]>(key, (prev = []) => prev.filter((t) => t.id !== id));
      void qc.invalidateQueries({ queryKey: key });
    },
  });

  return useMemo(
    () => ({
      tiers,
      allTiers,
      byId,
      isLoading: query.isLoading,
      error: query.error,
      /** Crée le tiers et le renvoie (ex. le facturier l'affecte aussitôt au document). */
      add: (draft: TierDraft) => addMutation.mutateAsync({ draft }),
      update: (id: string, draft: TierDraft) => updateMutation.mutateAsync({ id, draft }),
      remove: (id: string) => removeMutation.mutateAsync(id),
      /** Remet un tiers supprimé (bouton « Annuler » du message). */
      restore: (tier: Tier) => {
        const { id, createdAt: _c, updatedAt: _u, ...draft } = tier;
        return addMutation.mutateAsync({ draft, id });
      },
    }),
    [tiers, allTiers, byId, query.isLoading, query.error, addMutation, updateMutation, removeMutation],
  );
}
