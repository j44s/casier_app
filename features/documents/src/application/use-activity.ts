"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";

import type { PaymentRecord } from "@casier/banque/domain/payment";

import type { Activity } from "../domain/activity";
import type { EmailDraft } from "../domain/email";
import type { Item } from "../domain/item";
import { documentsApi } from "../infrastructure/documents-api";

import { activityKey, itemsKey, useUpdateItem } from "./use-items";

/** Activité d'un fichier (onglet « Activités » du viewer), la plus récente d'abord. */
export function useActivity(itemId: string) {
  return useQuery({ queryKey: [...activityKey, itemId], queryFn: () => documentsApi.activity(itemId) });
}

/**
 * Envoi d'un fichier par email. L'activité renvoyée est ajoutée tout de suite au journal en cache. Pas de message ici :
 * l'appelant affiche le succès ou l'erreur dans la langue de l'utilisateur.
 */
export function useSendEmail(itemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: EmailDraft) => documentsApi.sendEmail(itemId, draft),
    onSuccess: (sent) => qc.setQueryData<Activity[]>([...activityKey, itemId], (old = []) => [sent, ...old]),
  });
}

/** Interrupteur « Document vu » (droit `documents.update`, vérifié par le serveur). */
export function useSeen() {
  const update = useUpdateItem();
  const setSeen = useCallback((item: Item, seen: boolean) => update.mutate({ id: item.id, patch: { seen } }), [update]);
  return { setSeen, pending: update.isPending };
}

/**
 * Paiement d'une facture (panneaux de @casier/banque) : la facture à jour remplace l'ancienne dans la liste en cache, et
 * le journal est relu. Renvoie une promesse : le panneau attend l'enregistrement avant de revenir à la fiche.
 */
export function useAddPayment(itemId: string) {
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: (payment: PaymentRecord) => documentsApi.addPayment(itemId, payment),
    onSuccess: (item) =>
      qc.setQueryData<Item[]>(itemsKey, (old = []) => old.map((it) => (it.id === item.id ? item : it))),
    onError: (err) => toast.error(err.message),
    onSettled: () => void qc.invalidateQueries({ queryKey: [...activityKey, itemId] }),
  });
  return mutation.mutateAsync;
}
