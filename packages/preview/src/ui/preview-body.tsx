"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import type * as React from "react";

import { Button } from "@casier/ui/components/button";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";
import { extension, formatBytes, PREVIEW_COLORS, type PreviewFile, previewKind } from "../domain/file";
import type { Zoom } from "../domain/zoom";
import type {} from "../i18n/messages";

import { DocGlyph } from "./doc-glyph";

/**
 * Zone agrandie : `zoom` % de la zone visible, centrée (marges automatiques, qui retombent à 0 quand elle déborde, pour
 * que le défilement atteigne tous les bords).
 */
function ZoomFrame({ zoom, animate, children }: { zoom: Zoom; animate?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex size-full overflow-auto p-6">
      <div
        style={{ width: `${zoom}%`, height: `${zoom}%` }}
        className={cn(
          "m-auto shrink-0",
          animate && "transition-[width,height] duration-200 ease-out motion-reduce:transition-none",
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** Zone du document : fond sombre, document centré, au zoom donné (images, PDF et texte). */
export function PreviewBody({ file, zoom }: { file: PreviewFile; zoom: Zoom }) {
  const { t } = useTranslation("preview");
  const locale = useLocale();
  const kind = previewKind(file);
  const url = file.url;

  switch (kind) {
    case "image":
      return (
        <ZoomFrame zoom={zoom} animate>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={file.name} className="size-full object-contain drop-shadow-2xl" />
        </ZoomFrame>
      );
    case "pdf":
      // Visionneuse du navigateur sans sa barre d'outils, en mode « ajuster à la largeur » : zoomer élargit le cadre,
      // et la visionneuse réajuste la page sans recharger le document (ni perdre la page en cours).
      return (
        <div className="flex size-full overflow-x-auto">
          <iframe
            src={`${url}#toolbar=0&navpanes=0&view=FitH`}
            title={file.name}
            style={{ width: `${zoom}%` }}
            className="mx-auto h-full shrink-0 border-0"
          />
        </div>
      );
    case "video":
      return (
        <div className="grid size-full place-items-center p-6">
          <video src={url} controls className="max-h-full max-w-full shadow-2xl" />
        </div>
      );
    case "audio":
      return (
        <div className="grid size-full place-items-center p-6">
          <audio src={url} controls className="w-[min(480px,90%)]" />
        </div>
      );
    case "text":
      return <TextPreview file={file} zoom={zoom} />;
    default:
      return (
        <div className="grid size-full place-items-center p-6">
          <div className="grid justify-items-center gap-3 text-center text-white/80">
            <DocGlyph color={PREVIEW_COLORS[kind]} label={extension(file.name)} className="w-20" />
            <p>{t("body.noPreview")}</p>
            <Button nativeButton={false} render={<a href={file.downloadUrl ?? url} download={file.name} />}>
              <Download /> {t("body.download", { size: formatBytes(file.size, locale) })}
            </Button>
          </div>
        </div>
      );
  }
}

const MAX_TEXT = 512 * 1024;

/** Texte affiché comme une page blanche ; le zoom agit sur la taille du texte. */
function TextPreview({ file, zoom }: { file: PreviewFile; zoom: Zoom }) {
  const { t } = useTranslation("preview");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["preview-text", file.url, file.version],
    queryFn: async () => {
      const res = await fetch(file.url, { headers: { Range: `bytes=0-${MAX_TEXT - 1}` } });
      if (!res.ok) throw new Error();
      return res.text();
    },
    staleTime: Infinity,
  });

  if (isLoading || isError)
    return (
      <div className="grid size-full place-items-center text-white/70">
        {isLoading ? t("body.loading") : t("body.unreadable")}
      </div>
    );
  return (
    <div className="size-full overflow-auto p-6">
      <pre
        style={{ fontSize: `${zoom * 0.875}%` }}
        className={cn(
          "mx-auto min-h-full max-w-4xl bg-white p-8 font-mono leading-relaxed whitespace-pre-wrap text-zinc-900 shadow-2xl",
        )}
      >
        {data}
        {file.size > MAX_TEXT && `\n\n${t("body.truncated")}`}
      </pre>
    </div>
  );
}
