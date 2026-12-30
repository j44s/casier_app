"use client";

import type * as React from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { cn } from "../lib/utils";

const DURATION = 300;

/**
 * Contenu d'onglets côte à côte : changer d'onglet fait glisser le contenu vers la gauche ou la droite
 * selon sa position. Hors animation, les onglets masqués n'ont plus de hauteur (la page garde la
 * hauteur de l'onglet affiché) et sont inertes (ni focus ni clic).
 *
 * Pour éviter un saut quand on change d'onglet au milieu d'une longue page :
 * - la page remonte en douceur jusqu'au début du contenu (juste sous la barre d'onglets collée) ;
 * - la hauteur passe progressivement de celle de l'ancien onglet à celle du nouveau.
 *
 * `overflow-x: clip` (et non `hidden`) pour ne pas casser les éléments « sticky » à l'intérieur.
 * `scroll-mt-32` : barre d'application (h-14) + barre d'onglets (h-12) + espacement (gap-6).
 */
export function TabSlider({
  index,
  labels,
  children,
}: {
  index: number;
  /** Nom accessible de chaque panneau. */
  labels: string[];
  children: React.ReactNode[];
}) {
  const [settled, setSettled] = useState(index);
  const [height, setHeight] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLElement | null)[]>([]);
  const previous = useRef(index);

  useLayoutEffect(() => {
    if (previous.current === index) return;
    const root = rootRef.current;
    const from = panelRefs.current[previous.current];
    const to = panelRefs.current[index];
    previous.current = index;
    if (!root || !from || !to) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Si le début du contenu est passé sous la barre d'onglets, on y remonte.
    const offset = parseFloat(getComputedStyle(root).scrollMarginTop) || 0;
    if (root.getBoundingClientRect().top < offset - 1) {
      root.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
    if (reduced) return;

    // Hauteur figée sur l'ancien onglet (avant affichage), puis animée vers le nouveau.
    setHeight(from.offsetHeight);
    const frame = requestAnimationFrame(() => setHeight(to.offsetHeight));
    return () => cancelAnimationFrame(frame);
  }, [index]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSettled(index);
      setHeight(null);
    }, DURATION + 50);
    return () => clearTimeout(t);
  }, [index]);
  const animating = settled !== index;

  return (
    <div
      ref={rootRef}
      className="scroll-mt-32 overflow-x-clip"
      style={height === null ? undefined : { height, transition: `height ${DURATION}ms ease-out`, overflowY: "clip" }}
    >
      <div
        className="flex items-start transition-transform ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${index * 100}%)`, transitionDuration: `${DURATION}ms` }}
      >
        {children.map((child, i) => {
          const active = i === index;
          return (
            <section
              key={i}
              ref={(el) => {
                panelRefs.current[i] = el;
              }}
              role="tabpanel"
              aria-label={labels[i]}
              inert={!active}
              aria-hidden={!active}
              className={cn("w-full min-w-0 shrink-0", !active && !animating && "h-0 overflow-hidden")}
            >
              {child /* toujours monté : filtres et saisies conservés d'un onglet à l'autre */}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Barre d'onglets de page, collée sous la barre d'application (h-14) au défilement.
 * Hauteur fixe (h-12) : les autres éléments « sticky » de la page se placent dessous avec `top-26`.
 * Doit être un enfant direct du conteneur de la page (pas de l'en-tête) pour rester collée.
 */
export function StickyTabBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background/90 sticky top-14 z-[6] flex h-12 items-end backdrop-blur">
      <div className="w-full">{children}</div>
    </div>
  );
}
