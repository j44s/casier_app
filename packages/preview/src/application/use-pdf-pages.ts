"use client";

import { useEffect, useState } from "react";

import { type PreviewFile, previewKind } from "../domain/file";
import { openPdf, type PdfPages } from "../infrastructure/pdf-pages";

export type { PdfPages, RenderedPage } from "../infrastructure/pdf-pages";

/**
 * PDF ouvert avec pdf.js (nombre de pages, rendu des miniatures), fermé quand le fichier change ou que le composant
 * disparaît. `null` tant qu'il charge, hors PDF, ou si le PDF ne peut pas être lu.
 */
export function usePdfPages(file: Pick<PreviewFile, "name" | "mime" | "url" | "version"> | null | undefined) {
  const [pages, setPages] = useState<PdfPages | null>(null);
  const url = file && previewKind(file) === "pdf" ? file.url : null;
  const version = file?.version;

  useEffect(() => {
    setPages(null);
    if (!url) return;
    let current: PdfPages | null = null;
    let cancelled = false;
    openPdf(url)
      .then((p) => {
        if (cancelled) p.destroy();
        else setPages((current = p));
      })
      .catch(() => {}); // PDF illisible : pas de découpe, l'aperçu du navigateur reste disponible
    return () => {
      cancelled = true;
      current?.destroy();
    };
  }, [url, version]);

  return pages;
}
