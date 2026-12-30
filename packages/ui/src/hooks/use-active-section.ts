"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Élément qui défile : premier ancêtre défilant de l'élément, sinon la page. */
function scrollerOf(el: HTMLElement): Element {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  }
  return document.scrollingElement ?? document.documentElement;
}

/**
 * Position de défilement à partir de laquelle chaque section est active.
 *
 * Une section est active quand son haut a franchi la ligne de lecture (`offset` pixels sous le haut de la zone
 * visible). Les sections du bas, trop proches de la fin pour atteindre cette ligne, se partagent à parts égales la
 * fin du défilement (au moins la dernière demi-hauteur d'écran), avec la dernière section qui l'atteint.
 */
function layout(ids: readonly string[], offset: number) {
  const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
  if (els.length === 0) return null;
  const box = scrollerOf(els[0]!);
  const top = box.scrollTop;
  const max = Math.max(box.scrollHeight - box.clientHeight, 0);
  const starts = els.map((el) => el.getBoundingClientRect().top + top - offset);
  const unreachable = starts.findIndex((s) => s > max);
  if (unreachable !== -1) {
    const from = Math.max(unreachable - 1, 0);
    const zone = Math.max(starts[from - 1] ?? 0, Math.min(starts[from]!, max - box.clientHeight / 2), 0);
    const slice = (max - zone) / (els.length - from);
    for (let i = from; i < els.length; i++) starts[i] = zone + slice * (i - from);
  }
  starts[0] = 0;
  // Contenu plus court que la zone visible : rien ne défile, aucune section n'est « en cours de lecture ».
  return { els, box, starts, scrollable: max > 0 };
}

/**
 * Section en cours de lecture, pour mettre en surbrillance l'entrée d'un sommaire.
 *
 * - Toutes les sections s'allument à leur tour, même les plus courtes en bas de page (voir `layout`).
 * - `goTo(id)` descend en douceur jusqu'à une section et la marque tout de suite comme active, sans passer par les
 *   sections intermédiaires pendant l'animation.
 * - Fonctionne quel que soit l'élément qui défile (écoute du défilement en phase de capture).
 * - Recalcule aussi quand la mise en page change sans défilement (onglet affiché, contenu qui grandit ou rétrécit).
 * - Aucune section active (`null`) tant que le contenu tient dans la zone visible ; dès qu'il défile, le suivi reprend.
 * - `ids` vide (sommaire masqué, onglet inactif) : aucun suivi ; il reprend, recalculé, quand la liste revient.
 */
export function useActiveSection(ids: readonly string[], offset = 120) {
  const [active, setActive] = useState<string | null>(null);
  /** Pendant un défilement lancé par `goTo`, la section visée reste active. */
  const locked = useRef(false);
  const unlockTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const key = ids.join("|");

  useEffect(() => {
    const list = key ? key.split("|") : [];
    let frame = 0;
    const compute = () => {
      const l = layout(list, offset);
      // Aucune section (liste vide : sommaire masqué, onglet inactif) ou contenu qui ne défile pas : rien d'actif.
      if (!l || !l.scrollable) return setActive(null);
      const top = l.box.scrollTop + 1; // tolérance d'arrondi des positions fractionnaires
      const index = l.starts.reduce((acc, s, i) => (s <= top ? i : acc), 0);
      setActive(l.els[index]!.id);
    };
    const onScroll = () => {
      if (locked.current) {
        // Fin du défilement animé : plus aucun événement pendant 150 ms.
        clearTimeout(unlockTimer.current);
        unlockTimer.current = setTimeout(() => (locked.current = false), 150);
        return;
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(compute);
    };
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(compute);
    };
    compute();
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize);
    // Taille du contenu qui défile (et de ses enfants directs) : un onglet qui s'affiche ou se masque, une section qui
    // s'ouvre… changent les positions sans aucun défilement.
    const first = list.map((id) => document.getElementById(id)).find((el): el is HTMLElement => !!el);
    const observer = new ResizeObserver(onResize);
    if (first) {
      const box = scrollerOf(first);
      observer.observe(box);
      for (const child of Array.from(box.children)) observer.observe(child);
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(unlockTimer.current);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onResize);
    };
  }, [key, offset]);

  const goTo = useCallback(
    (id: string) => {
      const l = layout(key ? key.split("|") : [], offset);
      const i = l?.els.findIndex((el) => el.id === id) ?? -1;
      if (!l || i === -1) return;
      if (l.scrollable) setActive(id);
      locked.current = true;
      // Si la page ne bouge pas (section déjà en place), on déverrouille quand même.
      clearTimeout(unlockTimer.current);
      unlockTimer.current = setTimeout(() => (locked.current = false), 150);
      // Section du haut : alignée sous la ligne de lecture ; section du bas : au début de sa part de défilement.
      l.box.scrollTo({ top: Math.ceil(l.starts[i]! + 2), behavior: "smooth" });
    },
    [key, offset],
  );

  return { active, goTo };
}
