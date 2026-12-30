"use client";

import { type LucideIcon, Pencil } from "lucide-react";
import type * as React from "react";

import { Button } from "../components/button";
import { Card } from "../components/card";
import { useTranslation } from "../hooks/use-i18n";
import { cn } from "../lib/utils";

/**
 * Carte d'une section de page de réglages : icône facultative, titre, description, action à droite. `onEdit` ajoute
 * le bouton « Modifier » (ouvre un panneau latéral ; absent : lecture seule). `id` sert d'ancre (sommaire, lien).
 */
export function SectionCard({
  id,
  icon: Icon,
  title,
  description,
  action,
  onEdit,
  className,
  children,
}: {
  id?: string;
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  onEdit?: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Card id={id} className={cn("scroll-mt-20 gap-4 px-5 py-5", className)}>
      <div className="flex flex-wrap items-start gap-3">
        {Icon && (
          <span className="bg-primary/10 text-primary grid size-9 shrink-0 place-items-center rounded-lg">
            <Icon className="size-4" />
          </span>
        )}
        <div className="grid min-w-40 flex-1 gap-0.5">
          <h2 className="font-semibold">{title}</h2>
          {description && (
            <p className={cn("text-muted-foreground", { "text-xs": Icon, "text-sm": !Icon })}>{description}</p>
          )}
        </div>
        {action}
        {onEdit && (
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil /> {t("actions.edit")}
          </Button>
        )}
      </div>
      {children}
    </Card>
  );
}
