"use client";

import { ChevronRight, Download, Eye, FolderOpen } from "lucide-react";
import type * as React from "react";
import { useEffect, useRef } from "react";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { fileUrl } from "../application/use-items";
import { extension, fileKind, KIND_COLORS } from "../domain/format";
import type { Item } from "../domain/item";
import { countFiles, type ItemMap } from "../domain/tree";

import { DocGlyph } from "@casier/preview/ui/doc-glyph";
import { FOLDER_BASE_ICONS, FolderGlyph, ItemIcon } from "./file-icon";
import { useDocumentLabels } from "./use-labels";

/* ---------- types partagés ---------- */

/** Attributs et gestionnaires fournis par la fenêtre pour chaque élément (sélection, glisser-déposer…). */
export type BindItem = (
  item: Item,
) => React.HTMLAttributes<HTMLElement> & { draggable?: boolean; "data-item-id": string };

interface BaseProps {
  map: ItemMap;
  selected: Set<string>;
  dropTarget: string | null;
  bind: BindItem;
}

/** Vignette carrée : vraie miniature pour une image, glyphe sinon. */
function FinderThumb({ item, className, size }: { item: Item; className?: string; size?: number }) {
  const kind = fileKind(item);
  return (
    <div
      className={cn("grid shrink-0 place-items-center", className)}
      style={size ? { width: size, height: size } : undefined}
    >
      {kind === "folder" ? (
        <TypedFolder item={item} />
      ) : kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={fileUrl(item.id)}
          alt=""
          loading="lazy"
          draggable={false}
          className="max-h-[92%] max-w-[92%] rounded-[3px] bg-white object-contain shadow-sm ring-1 ring-black/10"
        />
      ) : (
        <DocGlyph color={KIND_COLORS[kind]} label={extension(item.name)} className="h-[92%] drop-shadow-sm" />
      )}
    </div>
  );
}

/** Dossier coloré selon sa base ; un dossier racine porte en plus le pictogramme de sa base. */
function TypedFolder({ item }: { item: Item }) {
  const Icon = item.folderType && item.parentId === null ? FOLDER_BASE_ICONS[item.folderType] : null;
  return (
    <div className="relative grid w-[92%] place-items-center">
      <FolderGlyph type={item.folderType} className="w-full drop-shadow-sm" />
      {Icon && (
        <Icon className="absolute top-[52%] left-1/2 size-[30%] -translate-x-1/2 -translate-y-1/2 text-white/85" />
      )}
    </div>
  );
}

/* ---------- vue Icônes ---------- */

export function IconsView({
  items,
  selected,
  dropTarget,
  bind,
  iconSize,
}: BaseProps & { items: Item[]; iconSize: number }) {
  return (
    <div
      className="grid content-start gap-x-2 gap-y-4 p-4"
      style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${iconSize + 40}px, 1fr))` }}
    >
      {items.map((item) => {
        const isSelected = selected.has(item.id);
        return (
          <div
            key={item.id}
            {...bind(item)}
            className="group flex cursor-default flex-col items-center gap-1.5 outline-none"
          >
            <div
              className={cn(
                "rounded-lg p-1.5 transition-colors",
                isSelected && "bg-foreground/10",
                dropTarget === item.id && "bg-primary/15 ring-primary ring-2",
              )}
            >
              <FinderThumb item={item} size={iconSize} />
            </div>
            <span
              className={cn(
                "line-clamp-2 max-w-full rounded px-1.5 py-px text-center text-[13px] leading-snug break-words",
                isSelected && "bg-primary text-primary-foreground",
              )}
              title={item.name}
            >
              {item.name}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- vue Colonnes ---------- */

export interface Column {
  /** Dossier affiché par la colonne (`null` = racine, `"flat"` = recherche ou récents). */
  id: string | null;
  items: Item[];
  /** Élément ouvert dans la colonne suivante. */
  activeId?: string;
}

export function ColumnsView({
  columns,
  map,
  selected,
  dropTarget,
  bind,
  preview,
  onOpen,
  onQuickLook,
}: BaseProps & {
  columns: Column[];
  preview?: Item;
  onOpen: (item: Item) => void;
  onQuickLook: (item: Item) => void;
}) {
  const { t } = useTranslation(["documents", "common"]);
  const labels = useDocumentLabels();
  const scroller = useRef<HTMLDivElement>(null);
  const signature = columns.map((c) => c.id).join("/") + (preview?.id ?? "");
  useEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth, behavior: "smooth" });
  }, [signature]);

  return (
    <div ref={scroller} className="flex h-full min-h-0 overflow-x-auto">
      {columns.map((col, i) => (
        <div
          key={`${col.id}-${i}`}
          data-column={col.id ?? "root"}
          className="flex h-full w-60 shrink-0 flex-col overflow-y-auto border-r p-1 text-[13px]"
        >
          {col.items.length === 0 && (
            <p className="text-muted-foreground p-3 text-center text-xs">{t("finder.emptyFolder")}</p>
          )}
          {col.items.map((item) => {
            const isSelected = selected.has(item.id);
            const isActive = col.activeId === item.id && !isSelected;
            return (
              <div
                key={item.id}
                {...bind(item)}
                className={cn(
                  "flex h-7 shrink-0 cursor-default items-center gap-2 rounded-md px-2 outline-none",
                  isActive && "bg-foreground/10",
                  isSelected && "bg-primary text-primary-foreground",
                  dropTarget === item.id && "bg-primary/15 ring-primary ring-1",
                )}
              >
                <ItemIcon item={item} className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{item.name}</span>
                {item.type === "folder" && <ChevronRight className="size-3.5 shrink-0 opacity-60" />}
              </div>
            );
          })}
        </div>
      ))}
      {preview && (
        <div className="flex h-full w-72 shrink-0 flex-col items-center gap-4 overflow-y-auto p-6 text-center">
          <FinderThumb item={preview} className="aspect-square w-40" />
          <div className="w-full min-w-0">
            <p className="truncate font-semibold" title={preview.name}>
              {preview.name}
            </p>
            <p className="text-muted-foreground text-xs">
              {labels.kind(preview)} ·{" "}
              {preview.type === "folder"
                ? t("finder.files", { count: countFiles(map, preview.id) })
                : labels.bytes(preview.size)}
            </p>
          </div>
          <dl className="w-full space-y-1.5 border-t pt-3 text-left text-xs">
            <InfoRow label={t("finder.created")} value={labels.date(preview.createdAt)} />
            <InfoRow label={t("finder.modified")} value={labels.date(preview.updatedAt)} />
          </dl>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => onQuickLook(preview)}>
              <Eye /> {t("finder.preview")}
            </Button>
            <Button size="sm" variant="outline" nativeButton={false} render={<a href={fileUrl(preview.id, true)} />}>
              <Download /> {t("common:actions.download")}
            </Button>
          </div>
          <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => onOpen(preview)}>
            <FolderOpen /> {t("finder.open")}
          </Button>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate">{value}</dd>
    </div>
  );
}
