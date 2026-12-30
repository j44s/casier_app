"use client";

import { useCallback } from "react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";

import type { SystemNotice } from "../domain/status";

type NoticeCopy = {
  label: string;
  title: string;
  description: string;
  actionLabel: string | null;
};

/**
 * Résout les libellés traduits d'une alerte système (ADR 0009).
 * Les champs dynamiques `title` / `message` reçus du serveur restent prioritaires.
 */
export function useNoticeCopy() {
  const { t } = useTranslation(["system-status", "common"]);

  const getNoticeCopy = useCallback(
    (notice: SystemNotice): NoticeCopy => ({
      label: t(`kinds.${notice.kind}.label`),
      title: notice.title ?? t(`kinds.${notice.kind}.title`),
      description: notice.message ?? t(`kinds.${notice.kind}.description`),
      actionLabel: notice.action ? t(`actions.${notice.action}`) : null,
    }),
    [t],
  );

  return { t, getNoticeCopy };
}
