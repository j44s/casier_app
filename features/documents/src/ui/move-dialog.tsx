"use client";

import { useForm } from "@tanstack/react-form";
import { useMemo } from "react";

import { Button } from "@casier/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@casier/ui/components/dialog";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { canMoveInto, type ItemMap, pathTo } from "../domain/tree";
import type { Item } from "../domain/item";
import { cn } from "@casier/ui/lib/utils";

import { FolderGlyph } from "./file-icon";

interface Props {
  item: Item | null;
  map: ItemMap;
  onOpenChange: (open: boolean) => void;
  onMove: (item: Item, targetId: string | null) => Promise<unknown>;
}

/** Choix du dossier de destination, basé sur TanStack Form. */
export function MoveDialog({ item, map, onOpenChange, onMove }: Props) {
  return (
    <Dialog open={item !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {item && <MoveForm key={item.id} item={item} map={map} onOpenChange={onOpenChange} onMove={onMove} />}
      </DialogContent>
    </Dialog>
  );
}

function MoveForm({ item, map, onOpenChange, onMove }: Props & { item: Item }) {
  const { t } = useTranslation(["documents", "common"]);
  const locale = useLocale();
  const folders = useMemo(
    () =>
      [...map.values()]
        .filter((f) => f.type === "folder" && canMoveInto(map, item, f.id))
        .map((f) => ({
          id: f.id,
          label: pathTo(map, f.id)
            .map((p) => p.name)
            .join(" › "),
        }))
        .sort((a, b) => a.label.localeCompare(b.label, locale, { numeric: true })),
    [map, item, locale],
  );

  const form = useForm({
    defaultValues: { target: "" },
    onSubmit: async ({ value }) => {
      if (!value.target) return;
      try {
        await onMove(item, value.target);
        onOpenChange(false);
      } catch {
        /* erreur affichée par la mutation */
      }
    },
  });

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle className="truncate pr-6">{t("moveDialog.title", { name: item.name })}</DialogTitle>
        <DialogDescription>{t("moveDialog.description")}</DialogDescription>
      </DialogHeader>

      <form.Field name="target">
        {(field) => (
          <div className="grid gap-2">
            <div
              role="radiogroup"
              aria-label={t("moveDialog.destination")}
              className="grid max-h-72 gap-0.5 overflow-y-auto rounded-lg border p-1"
            >
              {folders.map((f) => {
                const selected = field.state.value === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => field.handleChange(f.id)}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-md px-3 text-left text-sm transition-colors",
                      { "bg-primary/10 text-foreground font-medium": selected, "hover:bg-muted": !selected },
                    )}
                  >
                    <FolderGlyph className="h-5 w-6 shrink-0" />
                    <span className="truncate">{f.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </form.Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          {t("common:actions.cancel")}
        </Button>
        <form.Subscribe selector={(s) => [s.values.target, s.isSubmitting] as const}>
          {([target, isSubmitting]) => (
            <Button type="submit" disabled={!target || isSubmitting}>
              {t("moveDialog.submit")}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}
