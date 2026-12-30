"use client";

import { Check } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type * as React from "react";

import { StatusBadge } from "@casier/ui/custom/status-badge";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

/** Oui / Non en lecture, pour une option. */
export function YesNo({ on }: { on: boolean }) {
  const { t } = useTranslation(["parametres-entreprise", "common"]);
  return (
    <StatusBadge tone={on ? "success" : "neutral"} icon={on ? Check : undefined}>
      {on ? t("common:states.yes") : t("common:states.no")}
    </StatusBadge>
  );
}

/** Encadré d'information. */
export function Note({
  icon: Icon,
  children,
  className,
}: {
  icon: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("bg-muted/50 text-muted-foreground flex gap-3 rounded-lg border px-4 py-3 text-sm", className)}>
      <Icon className="text-foreground mt-0.5 size-4 shrink-0" />
      <div className="grid gap-1">{children}</div>
    </div>
  );
}
