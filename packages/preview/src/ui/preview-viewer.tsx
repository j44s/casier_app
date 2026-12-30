"use client";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  MoveHorizontal,
  PanelRightClose,
  PanelRightOpen,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useEffect, useState } from "react";
import type * as React from "react";

import { Button } from "@casier/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@casier/ui/components/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@casier/ui/components/tooltip";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";
import { formatBytes, type PreviewFile, previewKind } from "../domain/file";
import { FIT_ZOOM, isZoomable, stepZoom, type Zoom, ZOOM_STEPS } from "../domain/zoom";
import type {} from "../i18n/messages";

import { PreviewBody } from "./preview-body";

interface Props {
  /** Fichier affiché ; le viewer est ouvert tant qu'il y en a un. */
  file: PreviewFile | undefined;
  onClose: () => void;
  /** Place du fichier dans une liste : précédent / suivant (boutons et flèches du clavier). */
  nav?: { index: number; total: number; onChange: (index: number) => void };
  /** Pastille à gauche du titre (entreprise…). */
  badge?: React.ReactNode;
  /** Sous le titre ; par défaut, la taille du fichier. */
  description?: React.ReactNode;
  /** Commandes du bandeau, avant la navigation (« Document vu »…). */
  headerActions?: React.ReactNode;
  /** Commandes de la barre d'outils, à droite, avant le bouton du panneau (« Découper »…). */
  toolbarActions?: React.ReactNode;
  /** Panneau latéral (side) : rien n'est affiché, ni le bouton pour l'ouvrir, sans lui. */
  side?: React.ReactNode;
  /** Panneau ouvert à l'ouverture du viewer, sur grand écran seulement (fermé sur mobile). */
  sideDefaultOpen?: boolean;
  /** Écran qui remplace tout le viewer (découpe d'un PDF…), dans la même fenêtre. */
  takeover?: React.ReactNode;
}

/**
 * Viewer plein écran (docs/adr/0008) : bandeau (titre, navigation, fermer), barre d'outils (télécharger, zoom,
 * ajuster), document sur fond sombre, et un emplacement pour un panneau latéral fourni par l'écran qui l'ouvre. Le
 * viewer ne sait rien de ce panneau : il l'affiche, le masque et l'anime.
 */
export function PreviewViewer({
  file,
  onClose,
  nav,
  badge,
  description,
  headerActions,
  toolbarActions,
  side,
  sideDefaultOpen = true,
  takeover,
}: Props) {
  const { t } = useTranslation(["preview", "common"]);
  const locale = useLocale();
  const [sideOpen, setSideOpen] = useState(true);
  // Pas d'animation du panneau à l'ouverture du viewer : seulement quand on l'affiche ou le masque ensuite.
  const [animated, setAnimated] = useState(false);
  const [zoom, setZoom] = useState<Zoom>(FIT_ZOOM);
  const opened = file !== undefined;
  const fileId = file?.id;

  // À l'ouverture : panneau ouvert sur grand écran si on le demande, fermé sur mobile.
  useEffect(() => {
    if (!opened) return;
    setAnimated(false);
    setSideOpen(sideDefaultOpen && window.matchMedia("(min-width: 1024px)").matches);
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setAnimated(true)));
    return () => cancelAnimationFrame(frame);
  }, [opened, sideDefaultOpen]);

  // Chaque fichier s'ouvre ajusté.
  useEffect(() => setZoom(FIT_ZOOM), [fileId]);

  const hasPrev = !!nav && nav.index > 0;
  const hasNext = !!nav && nav.index < nav.total - 1;

  // Flèches : fichier précédent / suivant, sauf pendant une saisie ou dans le panneau.
  useEffect(() => {
    if (!nav || takeover) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, [role=combobox], [role=listbox], [role=group], aside, [data-preview-side]",
        )
      )
        return;
      if (e.key === "ArrowLeft" && hasPrev) nav.onChange(nav.index - 1);
      if (e.key === "ArrowRight" && hasNext) nav.onChange(nav.index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nav, takeover, hasPrev, hasNext]);

  const zoomable = file ? isZoomable(previewKind(file)) : false;

  return (
    <Dialog open={opened} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        finalFocus={false}
        className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none bg-zinc-800 p-0 ring-0 data-open:zoom-in-100 data-closed:zoom-out-100 sm:max-w-none"
      >
        {file && takeover
          ? takeover
          : file && (
              <>
                <header className="bg-viewer text-viewer-foreground flex h-14 shrink-0 items-center gap-3 px-3 sm:h-16 sm:px-5">
                  {badge}
                  <div className="min-w-0 flex-1">
                    <DialogTitle className="truncate text-base font-semibold text-inherit sm:text-lg">
                      {file.name}
                    </DialogTitle>
                    <DialogDescription className="truncate text-xs text-white/60">
                      {description ?? formatBytes(file.size, locale)}
                    </DialogDescription>
                  </div>
                  {headerActions}
                  {nav && nav.total > 1 && (
                    <div className="flex items-center gap-1">
                      <HeaderButton
                        label={t("viewer.previous")}
                        disabled={!hasPrev}
                        onClick={() => nav.onChange(nav.index - 1)}
                      >
                        <ChevronLeft />
                      </HeaderButton>
                      <span className="hidden text-xs text-white/70 tabular-nums sm:inline">
                        {t("viewer.position", { index: nav.index + 1, total: nav.total })}
                      </span>
                      <HeaderButton
                        label={t("viewer.next")}
                        disabled={!hasNext}
                        onClick={() => nav.onChange(nav.index + 1)}
                      >
                        <ChevronRight />
                      </HeaderButton>
                    </div>
                  )}
                  <HeaderButton label={t("common:actions.close")} onClick={onClose}>
                    <X />
                  </HeaderButton>
                </header>

                <div className="relative flex min-h-0 flex-1">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div
                      role="toolbar"
                      aria-label={t("viewer.toolbar")}
                      className="flex h-12 shrink-0 items-center gap-1 border-b border-white/10 bg-zinc-900 px-2 text-white sm:px-3"
                    >
                      <ToolButton
                        label={t("common:actions.download")}
                        render={<a href={file.downloadUrl ?? file.url} download={file.name} />}
                      >
                        <Download />
                      </ToolButton>
                      <div className="mx-1 h-5 w-px bg-white/15" />
                      <ToolButton
                        label={t("viewer.zoomOut")}
                        disabled={!zoomable || zoom <= ZOOM_STEPS[0]}
                        onClick={() => setZoom((z) => stepZoom(z, -1))}
                      >
                        <ZoomOut />
                      </ToolButton>
                      <span
                        aria-live="polite"
                        className={cn("w-14 text-center text-xs tabular-nums", !zoomable && "opacity-40")}
                      >
                        {!zoomable ? "—" : zoom === FIT_ZOOM ? t("viewer.fitted") : t("viewer.zoom", { value: zoom })}
                      </span>
                      <ToolButton
                        label={t("viewer.zoomIn")}
                        disabled={!zoomable || zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
                        onClick={() => setZoom((z) => stepZoom(z, 1))}
                      >
                        <ZoomIn />
                      </ToolButton>
                      <ToolButton
                        label={t("viewer.fit")}
                        disabled={!zoomable}
                        pressed={zoom === FIT_ZOOM}
                        onClick={() => setZoom(FIT_ZOOM)}
                      >
                        <MoveHorizontal />
                      </ToolButton>
                      <div className="flex-1" />
                      {toolbarActions}
                      {side && (
                        <ToolButton
                          label={sideOpen ? t("viewer.hideSide") : t("viewer.showSide")}
                          pressed={sideOpen}
                          onClick={() => setSideOpen((o) => !o)}
                        >
                          {sideOpen ? <PanelRightClose /> : <PanelRightOpen />}
                        </ToolButton>
                      )}
                    </div>
                    <div className="min-h-0 flex-1">
                      <PreviewBody key={file.id} file={file} zoom={zoom} />
                    </div>
                  </div>

                  {/* Panneau : à côté du document sur grand écran (sa largeur s'anime), par-dessus en dessous (il glisse
                    depuis la droite). Masqué sans être démonté, pour ne pas perdre la saisie ; `inert` le retire du
                    clavier et des lecteurs d'écran une fois fermé. */}
                  {side && (
                    <div
                      data-preview-side
                      inert={!sideOpen}
                      className={cn(
                        "absolute inset-x-0 top-12 bottom-0 z-10 flex justify-end overflow-hidden sm:left-auto sm:w-[440px] lg:static",
                        animated &&
                          "transition-[width,translate,box-shadow,visibility] duration-300 ease-out motion-reduce:transition-none",
                        {
                          "sm:shadow-2xl lg:w-[440px] lg:shadow-none": sideOpen,
                          "invisible translate-x-full lg:w-0 lg:translate-x-0": !sideOpen,
                        },
                      )}
                    >
                      <div className="h-full w-full shrink-0 sm:w-[440px]">{side}</div>
                    </div>
                  )}
                </div>
              </>
            )}
      </DialogContent>
    </Dialog>
  );
}

/* ---------- boutons ---------- */

/** Bouton icône du bandeau (texte clair sur fond sombre). */
export function HeaderButton({
  label,
  children,
  ...props
}: { label: string; children: React.ReactNode } & Omit<React.ComponentProps<typeof Button>, "children">) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className="text-inherit hover:bg-white/10 hover:text-white disabled:opacity-30"
      {...props}
    >
      {children}
    </Button>
  );
}

/** Bouton icône de la barre d'outils, avec infobulle ; `render` pour un lien (téléchargement). */
function ToolButton({
  label,
  pressed,
  render,
  children,
  ...props
}: {
  label: string;
  pressed?: boolean;
  render?: React.ReactElement;
  children: React.ReactNode;
} & Omit<React.ComponentProps<typeof Button>, "children" | "render">) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            aria-pressed={pressed}
            nativeButton={!render}
            render={render}
            className="text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-30 aria-pressed:bg-white/15 aria-pressed:text-white"
            {...props}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Bouton texte de la barre d'outils (« Découper »…), pour `toolbarActions`. */
export function ToolbarTextButton({ children, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button variant="ghost" size="sm" className="text-white/85 hover:bg-white/10 hover:text-white" {...props}>
      {children}
    </Button>
  );
}
