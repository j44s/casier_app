"use client";

import { ArrowRightLeft, Download, Eye, FolderOpen, Pencil, Trash2, UserRound } from "lucide-react";

import type { TierRole } from "@casier/tiers/domain/tier";
import { ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut } from "@casier/ui/components/context-menu";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { fileUrl } from "../../application/use-items";
import type { Item } from "../../domain/item";

type ItemContextMenuProps = {
  item: Item;
  tierRole?: TierRole | null;
  onOpen: (item: Item) => void;
  onViewTier?: (item: Item, role: TierRole) => void;
  onQuickLook: (item: Item) => void;
  onRename: (item: Item) => void;
  /** Absent : l'élément ne peut pas être déplacé (dossier racine ou sous-dossier de niveau ≥ 2). */
  onMove?: (item: Item) => void;
  /** Absent : l'élément ne peut pas être mis à la corbeille (invité qui ne l'a pas déposé). */
  onDelete?: (item: Item) => void;
};

/** Menu contextuel d'un élément (dossier ou fichier) dans l'explorateur Documents. */
export function ItemContextMenu({
  item,
  tierRole,
  onOpen,
  onViewTier,
  onQuickLook,
  onRename,
  onMove,
  onDelete,
}: ItemContextMenuProps) {
  const { t } = useTranslation(["documents", "common"]);
  return (
    <>
      <ContextMenuItem onClick={() => onOpen(item)}>
        <FolderOpen /> {t("contextMenu.open")}
      </ContextMenuItem>
      {tierRole && onViewTier && (
        <ContextMenuItem onClick={() => onViewTier(item, tierRole)}>
          <UserRound /> {t("contextMenu.viewTier", { context: tierRole })}
        </ContextMenuItem>
      )}
      {item.type === "file" && (
        <>
          <ContextMenuItem onClick={() => onQuickLook(item)}>
            <Eye /> {t("contextMenu.preview")}{" "}
            <ContextMenuShortcut>{t("contextMenu.previewShortcut")}</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem onClick={() => window.location.assign(fileUrl(item.id, true))}>
            <Download /> {t("common:actions.download")}
          </ContextMenuItem>
        </>
      )}
      <ContextMenuSeparator />
      <ContextMenuItem onClick={() => onRename(item)}>
        <Pencil /> {t("contextMenu.rename")}
      </ContextMenuItem>
      {onMove && (
        <ContextMenuItem onClick={() => onMove(item)}>
          <ArrowRightLeft /> {t("contextMenu.move")}
        </ContextMenuItem>
      )}
      {onDelete && (
        <>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" onClick={() => onDelete(item)}>
            <Trash2 /> {t("contextMenu.trash")} <ContextMenuShortcut>⌫</ContextMenuShortcut>
          </ContextMenuItem>
        </>
      )}
    </>
  );
}
