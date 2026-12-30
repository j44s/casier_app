"use client";

import { ArrowLeft, Lock } from "lucide-react";
import type * as React from "react";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

/** Cadre d'un panneau de paiement dans le viewer : en-tête avec retour, contenu défilant, pied fixe. */
export function SideFrame({
  title,
  onBack,
  backDisabled,
  children,
  footer,
  secure,
}: {
  title: string;
  onBack?: () => void;
  backDisabled?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Mention « Paiement 100 % sécurisé » au-dessus du pied. */
  secure?: boolean;
}) {
  const { t } = useTranslation("banque");
  return (
    <aside aria-label={title} className="bg-background text-foreground flex h-full min-h-0 w-full flex-col sm:border-l">
      <div className="flex items-center gap-2 border-b px-5 py-4">
        {onBack && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="-ml-2"
            disabled={backDisabled}
            onClick={onBack}
            aria-label={t("payment.back")}
            title={t("payment.back")}
          >
            <ArrowLeft />
          </Button>
        )}
        <h2 className="flex-1 font-semibold">{title}</h2>
      </div>
      <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-5 py-5">{children}</div>
      {(footer || secure) && (
        <div className="grid gap-2 border-t px-5 py-3">
          {secure && (
            <p className="text-muted-foreground flex items-center justify-center gap-1.5 text-xs">
              <Lock className="size-3" /> {t("payment.secure")}
            </p>
          )}
          {footer && <div className="flex justify-end gap-2">{footer}</div>}
        </div>
      )}
    </aside>
  );
}
