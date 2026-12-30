"use client";

import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { toast } from "sonner";

import type { FolderBase } from "../domain/folder-types";
import type { Item, ItemPatch } from "../domain/item";
import type { DocSpace } from "../domain/private-folder";
import type { ItemMap } from "../domain/tree";
import { documentsApi } from "../infrastructure/documents-api";

/**
 * Client HTTP et adresse des fichiers, exposés aux autres écrans (préchargement, export…) : un autre paquet ne
 * doit pas importer infrastructure/. Dans cet écran, l'interface passe par les hooks ci-dessous.
 */
export { documentsApi, fileUrl } from "../infrastructure/documents-api";

/** Clé TanStack Query de la liste des éléments (partagée avec les écrans qui préchargent ou ajoutent des fichiers). */
export const itemsKey = ["items"] as const;

/** Ajoute un élément créé (dossier, fichier importé) à la liste en cache, sans attendre de rechargement. */
export const addToItems = (qc: QueryClient, item: Item) =>
  qc.setQueryData<Item[]>(itemsKey, (old = []) => [...old, item]);

/** Tous les éléments, plus une Map indexée par id. `enabled: false` : pas de chargement (fenêtre fermée…). */
export function useItems({ enabled = true }: { enabled?: boolean } = {}) {
  const query = useQuery({ queryKey: itemsKey, queryFn: documentsApi.list, enabled });
  const map: ItemMap = useMemo(() => new Map((query.data ?? []).map((it) => [it.id, it])), [query.data]);
  return { ...query, items: query.data ?? [], map };
}

/**
 * Création de dossiers, un par appel, ajoutés aussitôt à la liste. Sans message : l'appelant enchaîne souvent
 * plusieurs créations (modèles « exercice », « tiers »…) et annonce le résultat. `refresh` resynchronise la liste
 * après un échec.
 */
export function useAddFolder() {
  const qc = useQueryClient();
  const add = useCallback(
    async (name: string, parentId: string | null, folderType?: FolderBase, space?: DocSpace, tierId?: string) => {
      const item = await documentsApi.createFolder(name, parentId, folderType, space, tierId);
      addToItems(qc, item);
      return item;
    },
    [qc],
  );
  const refresh = useCallback(() => qc.invalidateQueries({ queryKey: itemsKey }), [qc]);
  return { add, refresh };
}

/** Mise à jour optimiste : l'interface change tout de suite, puis se resynchronise. */
export function useUpdateItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: ItemPatch }) => documentsApi.update(id, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: itemsKey });
      const previous = qc.getQueryData<Item[]>(itemsKey);
      qc.setQueryData<Item[]>(itemsKey, (old = []) =>
        old.map((it) => {
          if (it.id !== id) return it;
          const next: Item = { ...it, updatedAt: Date.now() };
          if (patch.name !== undefined) next.name = patch.name;
          if (patch.parentId !== undefined) next.parentId = patch.parentId;
          if (patch.qualification === null) delete next.qualification;
          else if (patch.qualification !== undefined) next.qualification = patch.qualification;
          if (patch.seen === false) {
            delete next.seenAt;
            delete next.seenBy;
          } else if (patch.seen) next.seenAt = Date.now();
          return next;
        }),
      );
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(itemsKey, ctx.previous);
      toast.error(err.message);
    },
    onSuccess: (item) =>
      qc.setQueryData<Item[]>(itemsKey, (old = []) => old.map((it) => (it.id === item.id ? item : it))),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: itemsKey });
      void qc.invalidateQueries({ queryKey: activityKey });
    },
  });
}

/** Préfixe des clés d'activité (`[...activityKey, id]`) : toute mutation d'un fichier les rafraîchit. */
export const activityKey = ["activity"] as const;
