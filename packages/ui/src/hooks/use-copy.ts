"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useTranslation } from "./use-i18n";

/**
 * Copie dans le presse-papiers avec retour : toast de réussite (`message`, sinon « Copié dans le presse-papiers ») ou
 * d'échec, et `copied` vrai pendant 1,5 s (pour afficher une coche). `copy` renvoie `true` si la copie a réussi.
 */
export function useCopy() {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (value: string, message?: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      toast.error(t("clipboard.failed"), { description: t("clipboard.failedText") });
      return false;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1500);
    toast.success(message ?? t("clipboard.copied"), { id: "casier-copy" });
    return true;
  };

  return { copied, copy };
}
