"use client";

import { X } from "lucide-react";

import { cn } from "@casier/ui/lib/utils";

import { useNoticeCopy } from "../application/use-notice-copy";
import { useSystemStatus } from "../application/use-system-status";
import { canDismissNotice, isIslandNotice } from "../domain/status";
import { resolveServiceLabel, STATUS_VISUAL } from "./status-style";

type SystemStatusBannerProps = {
  /** Si renseigné, limite l'encart à l'alerte visant ce service précis. */
  service?: string;
  className?: string;
};

/**
 * Option D — Encart contextuel discret sous le header pour un service impacté
 * (incident ou ralentissement). Peut aussi être embarqué dans un écran précis via `service`.
 */
export function SystemStatusBanner({ service, className }: SystemStatusBannerProps) {
  const { notices, dismiss, recheckConnection, reload } = useSystemStatus();
  const { t, getNoticeCopy } = useNoticeCopy();

  const notice = notices.find((item) => {
    if (service) return item.service === service;
    return !isIslandNotice(item) && Boolean(item.service);
  });

  if (!notice) return null;

  const visual = STATUS_VISUAL[notice.kind];
  const Icon = visual.icon;
  const copy = getNoticeCopy(notice);
  const serviceName = resolveServiceLabel(notice.service, t);
  const dismissible = canDismissNotice(notice);
  const runAction = notice.action === "reload" ? reload : recheckConnection;

  return (
    <div
      role="status"
      className={cn(
        "print:hidden flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs",
        visual.surfaceClass,
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
        <Icon className="mt-0.5 size-3.5 shrink-0 sm:mt-0" aria-hidden />
        <p className="min-w-0 leading-snug">
          <strong className="font-semibold">
            {serviceName ? `${serviceName} : ` : ""}
            {copy.title}
          </strong>
          <span className="opacity-85"> — {copy.description}</span>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {copy.actionLabel ? (
          <button
            type="button"
            onClick={runAction}
            className="font-medium underline underline-offset-2 hover:opacity-80"
          >
            {copy.actionLabel}
          </button>
        ) : null}
        {dismissible ? (
          <button
            type="button"
            onClick={() => dismiss(notice.id)}
            aria-label={t("actions.dismiss")}
            className="grid size-5 place-items-center rounded transition-opacity hover:bg-current/10"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        ) : null}
      </div>
    </div>
  );
}
