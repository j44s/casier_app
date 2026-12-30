"use client";

import { Check, Pencil, type Store, Trash2 } from "lucide-react";

import { Button } from "@casier/ui/components/button";
import { TableCell } from "@casier/ui/components/table";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

type SettingsEmptyBoxProps = {
  icon: typeof Store;
  text: string;
};

/** État vide standardisé des onglets de paramétrage du journal de caisse. */
export function SettingsEmptyBox({ icon: Icon, text }: SettingsEmptyBoxProps) {
  return (
    <div className="text-muted-foreground grid min-h-48 place-content-center justify-items-center gap-2 rounded-xl border border-dashed p-8 text-center text-sm">
      <Icon className="size-7 opacity-70" />
      <span>{text}</span>
    </div>
  );
}

type EditRowActionsProps = {
  onSave: () => void;
  onCancel: () => void;
};

/** Cellule d'actions pour une ligne en cours d'édition (Enregistrer / Annuler). */
export function EditRowActions({ onSave, onCancel }: EditRowActionsProps) {
  const { t } = useTranslation("common");
  return (
    <TableCell className="pr-4 text-right whitespace-nowrap">
      <Button variant="ghost" size="icon-sm" onClick={onSave} aria-label={t("actions.save")}>
        <Check />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onCancel}
        className="text-destructive"
        aria-label={t("actions.cancel")}
      >
        <Trash2 />
      </Button>
    </TableCell>
  );
}

type RowActionsProps = {
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
};

/** Cellule d'actions pour une ligne en lecture (Modifier / Supprimer). */
export function RowActions({ canEdit, canDelete, onEdit, onDelete }: RowActionsProps) {
  const { t } = useTranslation("common");
  return (
    <TableCell className="pr-4 text-right whitespace-nowrap">
      {canEdit && (
        <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={t("actions.edit")}>
          <Pencil />
        </Button>
      )}
      {canDelete && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-destructive"
          onClick={onDelete}
          aria-label={t("actions.delete")}
        >
          <Trash2 />
        </Button>
      )}
    </TableCell>
  );
}
