/*
 * Client HTTP des routes /api des fichiers (handlers dans server/routes/*). Renvoie les types du domaine ; les
 * erreurs du serveur (`{ error, code, params }`) deviennent des `Error` avec leur texte traduit (`apiErrorText`).
 * Pas de React ni de cache ici : c'est le rôle de TanStack Query, dans application/.
 */
import type { PaymentRecord } from "@casier/banque/domain/payment";
import { i18n } from "@casier/core/i18n";

import type { Activity } from "../domain/activity";
import type { EmailDraft } from "../domain/email";
import type { FolderBase } from "../domain/folder-types";
import type { Item, ItemPatch } from "../domain/item";
import type { DocSpace } from "../domain/private-folder";
import type { SplitPlan } from "@casier/preview/domain/split";
import type { RestoreResult, TrashEntry, TrashEvent } from "../domain/trash";
import type {} from "../i18n/messages";
import { apiErrorText } from "./messages";

/** Textes d'erreur du transport, dans la langue de l'interface (celle que `LocaleProvider` donne à l'instance). */
const t = () => i18n.getFixedT(null, "documents");

async function json<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(apiErrorText(data) ?? t()("errors.http", { status: res.status }));
  return data as T;
}

export const documentsApi = {
  list: () => fetch("/api/items", { cache: "no-store" }).then((r) => json<Item[]>(r)),

  createFolder: (
    name: string,
    parentId: string | null,
    folderType?: FolderBase,
    space: DocSpace = "shared",
    tierId?: string,
  ) =>
    fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, parentId, folderType, space, ...(tierId ? { tierId } : {}) }),
    }).then((r) => json<Item>(r)),

  update: (id: string, patch: ItemPatch) =>
    fetch(`/api/items/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).then((r) => json<Item>(r)),

  /** Activité d'un fichier, la plus récente d'abord. */
  activity: (id: string) =>
    fetch(`/api/items/${encodeURIComponent(id)}/activity`, { cache: "no-store" }).then((r) => json<Activity[]>(r)),

  /** Envoi d'un fichier par email (simulé par le serveur) ; renvoie l'activité créée. */
  sendEmail: (id: string, draft: EmailDraft) =>
    fetch(`/api/items/${encodeURIComponent(id)}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    }).then((r) => json<Activity>(r)),

  /** Enregistre un paiement sur une facture (déclaré ou virement Bridge) ; renvoie la facture à jour. */
  addPayment: (id: string, payment: PaymentRecord) =>
    fetch(`/api/items/${encodeURIComponent(id)}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payment),
    }).then((r) => json<Item>(r)),

  /** Découpe un PDF selon le plan : nouveaux fichiers dans le même dossier, original à la corbeille. */
  split: (id: string, plan: SplitPlan) =>
    fetch(`/api/items/${encodeURIComponent(id)}/split`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan }),
    }).then((r) => json<{ created: Item[]; trashed: string[] }>(r)),

  /** Met à la corbeille ; renvoie les identifiants qui disparaissent de la vue (l'élément et son contenu). */
  trash: (id: string) =>
    fetch(`/api/items/${encodeURIComponent(id)}`, { method: "DELETE" }).then((r) => json<{ trashed: string[] }>(r)),

  listTrash: (space: DocSpace) =>
    fetch(`/api/trash?space=${space}`, { cache: "no-store" }).then((r) => json<TrashEntry[]>(r)),

  restore: (id: string) =>
    fetch(`/api/trash/${encodeURIComponent(id)}/restore`, { method: "POST" }).then((r) => json<RestoreResult>(r)),

  /** Suppression définitive d'un élément de la corbeille. */
  purge: (id: string) =>
    fetch(`/api/trash/${encodeURIComponent(id)}`, { method: "DELETE" }).then((r) => json<{ deleted: string[] }>(r)),

  trashHistory: (space: DocSpace) =>
    fetch(`/api/trash/history?space=${space}`, { cache: "no-store" }).then((r) => json<TrashEvent[]>(r)),
  emptyTrash: (space: DocSpace) =>
    fetch(`/api/trash?space=${space}`, { method: "DELETE" }).then((r) => json<{ purged: number }>(r)),

  /** Import d'un fichier avec suivi de progression (XHR, car fetch ne l'expose pas). */
  upload: (file: File, parentId: string | null, onProgress: (loaded: number) => void, space: DocSpace = "shared") =>
    new Promise<Item>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const form = new FormData();
      form.append("file", file);
      if (parentId) form.append("parentId", parentId);
      form.append("space", space);
      xhr.open("POST", "/api/upload");
      xhr.responseType = "json";
      xhr.upload.onprogress = (e) => onProgress(e.loaded);
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response as Item);
        else reject(new Error(apiErrorText(xhr.response) ?? t()("errors.http", { status: xhr.status })));
      };
      xhr.onerror = () => reject(new Error(t()("errors.connection")));
      xhr.send(form);
    }),
};

/** Adresse du contenu d'un fichier : affichage dans le navigateur, ou téléchargement. */
export const fileUrl = (id: string, download = false) =>
  `/api/files/${encodeURIComponent(id)}${download ? "?download=1" : ""}`;
