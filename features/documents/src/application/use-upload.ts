"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { useTranslation } from "@casier/ui/hooks/use-i18n";

import type { DocSpace } from "../domain/private-folder";
import { documentsApi } from "../infrastructure/documents-api";
import { addToItems } from "./use-items";

/** Analyse Factur-X (simulée) d'un fichier avant import. */
export { detectFacturX } from "../infrastructure/factur-x";

/** Vérification d'un fichier avant import (conformité, PDF protégé, qualité d'image, empreinte). */
export { inspectFile, type Inspection } from "./inspect-file";

interface UploadState {
  total: number;
  done: number;
  current: string;
  /** Progression globale 0–100. */
  percent: number;
}

/** Importe un fichier (progression en octets envoyés) et l'ajoute à la liste ; les erreurs sont laissées à l'appelant. */
export function useUploadFile() {
  const qc = useQueryClient();
  return useCallback(
    async (file: File, parentId: string | null, onProgress: (loaded: number) => void, space?: DocSpace) => {
      const item = await documentsApi.upload(file, parentId, onProgress, space);
      addToItems(qc, item);
      return item;
    },
    [qc],
  );
}

/** Importe une liste de fichiers un par un, avec progression globale. */
export function useUpload() {
  const uploadFile = useUploadFile();
  const { t } = useTranslation("documents");
  const [state, setState] = useState<UploadState | null>(null);

  const upload = useCallback(
    /** `space` : espace visé quand `parentId` est la racine (sinon celui du dossier). */
    async (files: File[], parentId: string | null, space: DocSpace = "shared") => {
      if (!files.length) return;
      const totalBytes = files.reduce((s, f) => s + f.size, 0) || 1;
      let sentBefore = 0;
      let ok = 0;
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setState({ total: files.length, done: i, current: f.name, percent: (sentBefore / totalBytes) * 100 });
        try {
          await uploadFile(
            f,
            parentId,
            (loaded) =>
              setState((s) => s && { ...s, percent: ((sentBefore + Math.min(loaded, f.size)) / totalBytes) * 100 }),
            space,
          );
          ok++;
        } catch (err) {
          toast.error(t("toasts.itemError", { name: f.name, message: (err as Error).message }));
        }
        sentBefore += f.size;
      }
      setState({ total: files.length, done: files.length, current: "", percent: 100 });
      setTimeout(() => setState(null), 800);
      if (ok) toast.success(t("toasts.uploaded", { count: ok }));
    },
    [uploadFile, t],
  );

  return { upload, state };
}
