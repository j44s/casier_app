"use client";

import type * as React from "react";

import { DocGlyph } from "@casier/preview/ui/doc-glyph";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { FolderGlyph } from "../file-icon";

/** Squelette de chargement de la vue Icônes. */
export function LoadingIcons() {
  const { t } = useTranslation(["documents", "common"]);
  return (
    <div
      className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-4 p-4"
      aria-busy="true"
      aria-label={t("browser.loading")}
    >
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} className="flex flex-col items-center gap-2">
          <div className="bg-muted size-[72px] animate-pulse rounded-lg" />
          <div className="bg-muted h-3 w-16 animate-pulse rounded" />
        </div>
      ))}
    </div>
  );
}

type EmptyStateProps = {
  title: string;
  text: string;
  action?: React.ReactNode;
};

/** État vide illustré d'un dossier ou d'une recherche sans résultat. */
export function EmptyState({ title, text, action }: EmptyStateProps) {
  return (
    <div className="text-muted-foreground grid h-full place-content-center justify-items-center px-6 py-14 text-center">
      <div className="relative mb-6 h-28 w-52" aria-hidden="true">
        <FolderGlyph className="absolute top-4 left-2 w-24 -rotate-6 drop-shadow-md" />
        <DocGlyph color="var(--primary)" className="absolute top-0 left-[90px] w-12 rotate-6 drop-shadow-md" />
        <FolderGlyph className="absolute top-10 right-0 w-20 drop-shadow-md" />
      </div>
      <p className="text-foreground mb-1 text-lg font-bold">{title}</p>
      <p className="max-w-sm text-sm">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
