"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useTranslation } from "@casier/ui/hooks/use-i18n";

import type { SplitPlan } from "@casier/preview/domain/split";

import type { Item } from "../domain/item";
import { documentsApi } from "../infrastructure/documents-api";

import { itemsKey } from "./use-items";

/** Découpe d'un PDF : les nouveaux fichiers remplacent l'original (à la corbeille) dans la liste en cache. */
export function useSplitDocument() {
  const qc = useQueryClient();
  const { t } = useTranslation("documents");
  return useMutation({
    mutationFn: ({ id, plan }: { id: string; plan: SplitPlan }) => documentsApi.split(id, plan),
    onSuccess: ({ created, trashed }) => {
      qc.setQueryData<Item[]>(itemsKey, (old = []) => [...old.filter((it) => !trashed.includes(it.id)), ...created]);
      toast.success(t("toasts.split", { count: created.length }), { description: t("toasts.splitDetail") });
    },
    onError: (err) => toast.error(err.message),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: itemsKey });
      void qc.invalidateQueries({ queryKey: ["trash"] });
    },
  });
}
