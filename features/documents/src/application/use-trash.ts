"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useTranslation } from "@casier/ui/hooks/use-i18n";

import type { Item } from "../domain/item";
import type { DocSpace } from "../domain/private-folder";
import type { RestoreResult } from "../domain/trash";
import { documentsApi } from "../infrastructure/documents-api";
import { itemsKey } from "./use-items";

/** Toutes les requêtes de la corbeille commencent par ["trash"] : on les rafraîchit ensemble. */
const trashKey = (space: DocSpace) => ["trash", space] as const;

/** Contenu de la corbeille d'un espace. */
export function useTrash(space: DocSpace, enabled = true) {
  return useQuery({ queryKey: trashKey(space), queryFn: () => documentsApi.listTrash(space), enabled });
}

/** Journal de la corbeille ; sa clé commence par ["trash"] : il se rafraîchit avec la corbeille. */
export function useTrashHistory(space: DocSpace, enabled = true) {
  return useQuery({
    queryKey: [...trashKey(space), "history"],
    queryFn: () => documentsApi.trashHistory(space),
    enabled,
  });
}

/** Met des éléments à la corbeille. Le message propose « Annuler » : tout revient aussitôt à sa place. */
export function useTrashItems() {
  const qc = useQueryClient();
  const restore = useRestoreItems();
  const { t } = useTranslation(["documents", "common"]);
  return useMutation({
    mutationFn: async (list: Item[]) => {
      const hidden: string[] = [];
      const done: Item[] = [];
      for (const it of list) {
        try {
          hidden.push(...(await documentsApi.trash(it.id)).trashed);
          done.push(it);
        } catch (err) {
          toast.error(t("toasts.itemError", { name: it.name, message: (err as Error).message }));
        }
      }
      return { hidden, done };
    },
    onSuccess: ({ hidden, done }) => {
      const gone = new Set(hidden);
      qc.setQueryData<Item[]>(itemsKey, (old = []) => old.filter((it) => !gone.has(it.id)));
      void qc.invalidateQueries({ queryKey: ["trash"] });
      if (!done.length) return;
      const title =
        done.length === 1
          ? t("toasts.trashedOne", { name: done[0].name })
          : t("toasts.trashedMany", { count: done.length });
      toast.success(title, {
        description: t("toasts.trashedDetail"),
        action: {
          label: t("common:actions.cancel"),
          onClick: () =>
            restore.mutate(
              done.map((it) => it.id),
              {
                onSuccess: () => toast.success(t("toasts.restored", { count: done.length })),
              },
            ),
        },
      });
    },
  });
}

/** Restaure des éléments de la corbeille (le message est laissé à l'appelant, qui connaît le contexte). */
export function useRestoreItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const results: RestoreResult[] = [];
      for (const id of ids) {
        try {
          results.push(await documentsApi.restore(id));
        } catch (err) {
          toast.error((err as Error).message);
        }
      }
      return results;
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: itemsKey });
      void qc.invalidateQueries({ queryKey: ["trash"] });
    },
  });
}

/** Suppression définitive d'éléments de la corbeille. */
export function usePurgeItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      let ok = 0;
      for (const id of ids) {
        try {
          await documentsApi.purge(id);
          ok++;
        } catch (err) {
          toast.error((err as Error).message);
        }
      }
      return ok;
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ["trash"] }),
  });
}

/** Vide la corbeille d'un espace (suppression définitive). */
export function useEmptyTrash() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (space: DocSpace) => documentsApi.emptyTrash(space),
    onError: (err) => toast.error(err.message),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["trash"] }),
  });
}
