"use client";

import { useCallback, useMemo } from "react";
import { toast } from "sonner";

import { useTranslation } from "@casier/ui/hooks/use-i18n";

import type { Item, ItemPatch } from "../domain/item";
import {
  type DocumentType,
  folderForTier,
  INVOICE_BASE,
  invoiceFolders,
  type QualificationDraft,
  splitName,
  toQualification,
} from "../domain/qualification";

import { useAddFolder, useItems, useUpdateItem } from "./use-items";

/**
 * Tiers proposés comme « Dossier concerné » d'une facture (clients ou fournisseurs de l'espace du fichier), et
 * création à la demande d'un dossier lié par `tierId` dans le premier dossier racine de la base.
 */
export function useInvoiceFolders(file: Pick<Item, "space">, type: DocumentType | "") {
  const { items } = useItems();
  const { add } = useAddFolder();
  const { t } = useTranslation("documents");
  const base = type ? INVOICE_BASE[type] : undefined;
  const { roots, folders } = useMemo(
    () => (base ? invoiceFolders(items, file, base) : { roots: [], folders: [] }),
    [items, file, base],
  );
  const root = roots[0];

  const create = useCallback(
    async (name: string, tierId?: string) => {
      if (!root || !base) return null;
      try {
        const folder = await add(name, root.id, undefined, undefined, tierId);
        toast.success(t("toasts.folderCreated", { context: base, name: folder.name }));
        return folder;
      } catch (err) {
        toast.error((err as Error).message);
        return null;
      }
    },
    [add, root, base, t],
  );

  /** Retrouve le dossier déjà lié à ce tiers, ou le crée à la volée avec `tierId`. */
  const ensureTierFolder = useCallback(
    async (tier: { id: string; name: string }) => {
      if (!base) return null;
      const existing = folderForTier(items, file, base, tier);
      if (existing) return existing;
      return create(tier.name, tier.id);
    },
    [items, file, base, create],
  );

  return { base, folders, canCreate: Boolean(root), create, ensureTierFolder };
}

/** Enregistre la qualification d'un fichier (et son nouveau nom s'il a changé) ; vrai si l'enregistrement a réussi. */
export function useQualify() {
  const update = useUpdateItem();
  const { t } = useTranslation("documents");
  const save = useCallback(
    async (item: Item, draft: QualificationDraft) => {
      const patch: ItemPatch = { qualification: toQualification(draft) };
      const name = draft.baseName.trim() + splitName(item.name).ext;
      if (name !== item.name) patch.name = name;
      try {
        await update.mutateAsync({ id: item.id, patch });
        toast.success(t("toasts.documentSaved"));
        return true;
      } catch {
        return false; // message déjà affiché par useUpdateItem
      }
    },
    [update, t],
  );
  return { save, saving: update.isPending };
}
