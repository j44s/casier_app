import {
  BookOpenCheck,
  Building2,
  Calculator,
  ClipboardList,
  HandCoins,
  Landmark,
  Lightbulb,
  type LucideIcon,
  Scale,
  ShieldCheck,
  Truck,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import type * as React from "react";

import { type FolderBase, folderColors } from "../domain/folder-types";
import { extension, fileKind, KIND_COLORS } from "../domain/format";
import type { Item } from "../domain/item";
import { DocGlyph } from "@casier/preview/ui/doc-glyph";
import { cn } from "@casier/ui/lib/utils";

/** Pictogramme de chaque base, affiché sur les dossiers racines. */
export const FOLDER_BASE_ICONS: Record<FolderBase, LucideIcon> = {
  "aides-et-subventions": HandCoins,
  assurances: ShieldCheck,
  banque: Landmark,
  "biens-professionnels": Building2,
  client: Users,
  "conseil-economique-et-strategique": Lightbulb,
  fournisseur: Truck,
  inventaires: ClipboardList,
  juridique: Scale,
  "notes-de-frais-gerant": Wallet,
  reglementations: BookOpenCheck,
  "resultats-et-fiscalite": Calculator,
  social: UserCheck,
};

export function FolderGlyph({ className, type }: { className?: string; type?: FolderBase }) {
  return (
    <svg viewBox="0 0 64 52" className={className} style={folderColors(type) as React.CSSProperties} aria-hidden="true">
      <path d="M4 8a4 4 0 0 1 4-4h16l6 6h26a4 4 0 0 1 4 4v4H4z" fill="var(--folder-tab)" />
      <path d="M4 16h56v30a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="var(--folder)" />
      <path d="M4 16h56v3H4z" fill="#fff" opacity=".35" />
    </svg>
  );
}

/** Petite icône (vue liste, dialogues). */
export function ItemIcon({ item, className }: { item: Item; className?: string }) {
  const kind = fileKind(item);
  if (kind === "folder") return <FolderGlyph type={item.folderType} className={cn("h-5 w-6", className)} />;
  return <DocGlyph color={KIND_COLORS[kind]} className={cn("h-6 w-5", className)} />;
}

/** Couleurs par extension, pour les documents qui ne sont pas (encore) des éléments du casier. */
const EXTENSION_COLORS: Record<string, string> = {
  PDF: "oklch(0.58 0.22 25)",
  DOC: "oklch(0.55 0.17 255)",
  DOCX: "oklch(0.55 0.17 255)",
  XLS: "oklch(0.58 0.15 150)",
  XLSX: "oklch(0.58 0.15 150)",
  CSV: "oklch(0.58 0.15 150)",
  PNG: "oklch(0.67 0.2 35)",
  JPG: "oklch(0.67 0.2 35)",
  JPEG: "oklch(0.67 0.2 35)",
  ZIP: "oklch(0.7 0.02 260)",
};

export const extensionColor = (ext: string) => EXTENSION_COLORS[ext.toUpperCase()] ?? "oklch(0.7 0.02 260)";

/** Icône de document à partir du seul nom de fichier (couleur et libellé selon l'extension). */
export function ExtensionIcon({ name, className }: { name: string; className?: string }) {
  const ext = extension(name);
  return <DocGlyph color={extensionColor(ext)} label={ext || undefined} className={cn("shrink-0", className)} />;
}
