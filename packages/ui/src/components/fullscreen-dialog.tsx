"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import type * as React from "react";

import { cn } from "../lib/utils";

/**
 * Fenêtre plein écran partagée par la recherche et le dépôt de documents : voile sombre et flouté,
 * contenu centré en haut de l'écran, fermeture par Échap ou clic dans le vide.
 */
export function FullscreenDialog({
  open,
  onOpenChange,
  title,
  initialFocus,
  containerClassName,
  className,
  children,
  ...popupProps
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Titre lu par les lecteurs d'écran. */
  title: string;
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** Classes du conteneur centré (largeur maximale notamment). */
  containerClassName?: string;
  children: React.ReactNode;
} & Omit<React.ComponentProps<"div">, "title" | "children">) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 bg-black/40 duration-200 supports-backdrop-filter:backdrop-blur-sm" />
        <DialogPrimitive.Popup
          initialFocus={initialFocus}
          // Ne pas redonner le focus au bouton d'ouverture à la fermeture (anneau + infobulle parasites).
          finalFocus={false}
          // `className` complète ou remplace ces classes (ex. `pt-6` pour coller le contenu en haut de l'écran).
          className={cn(
            "data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-top-4 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 overflow-y-auto px-4 pt-[10vh] pb-10 duration-200 outline-none sm:px-6",
            className,
          )}
          onClick={(e) => {
            // Un clic dans le vide (hors du contenu) ferme la fenêtre.
            if (e.target === e.currentTarget) onOpenChange(false);
          }}
          {...popupProps}
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          <div className={cn("mx-auto w-full", containerClassName)}>{children}</div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export const FullscreenDialogClose = DialogPrimitive.Close;
