"use client";

import { useCallback, useRef, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@casier/ui/components/alert-dialog";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import type {} from "../i18n/messages";

/**
 * Saisie en cours dans un panneau de l'aperçu : `setDirty` la signale, `guard(action)` demande confirmation avant une
 * action qui la ferait perdre (fichier suivant, fermeture, découpe). L'action remet l'état à « rien à perdre ».
 * `dialog` est la confirmation, à placer dans le rendu.
 */
export function useUnsavedGuard() {
  const { t } = useTranslation("preview");
  const dirty = useRef(false);
  const [pending, setPending] = useState<(() => void) | null>(null);

  const setDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);
  const guard = useCallback((action: () => void) => {
    const run = () => {
      dirty.current = false;
      action();
    };
    if (dirty.current) setPending(() => run);
    else run();
  }, []);

  const dialog = (
    <AlertDialog open={pending !== null} onOpenChange={(o) => !o && setPending(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("unsaved.title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("unsaved.description")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("unsaved.keep")}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              const action = pending;
              setPending(null);
              action?.();
            }}
          >
            {t("unsaved.discard")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { guard, setDirty, dialog };
}
