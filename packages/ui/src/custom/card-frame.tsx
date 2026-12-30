"use client";

import type * as React from "react";

import { cn } from "../lib/utils";

/**
 * Action d'une carte (accueil) : `href` en fait un lien, rendu par `link` (le `Link` de Next.js dans un écran ; `<a>`
 * par défaut, ce paquet ne dépendant pas de Next.js) ; `onClick` en fait un bouton (ex. message « bientôt
 * disponible ») ; sans l'un ni l'autre, la carte n'est pas cliquable.
 */
export type CardAction = {
  href?: string;
  link?: React.ElementType<{ href: string; className?: string; children?: React.ReactNode }>;
  onClick?: () => void;
};

const INTERACTIVE =
  "hover:border-foreground/25 focus-visible:ring-ring outline-none hover:shadow-sm focus-visible:ring-2";

/** Cadre d'une carte : lien, bouton ou simple bloc selon son action (`CardAction`). */
export function CardFrame({
  href,
  link: LinkComponent = "a",
  onClick,
  className,
  label,
  children,
}: CardAction & { className: string; label?: string; children: React.ReactNode }) {
  if (href)
    return (
      <LinkComponent href={href} className={cn(className, INTERACTIVE)}>
        {children}
      </LinkComponent>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cn(className, "w-full cursor-pointer text-left", INTERACTIVE)}>
        {children}
      </button>
    );
  return (
    <section aria-label={label} className={className}>
      {children}
    </section>
  );
}
