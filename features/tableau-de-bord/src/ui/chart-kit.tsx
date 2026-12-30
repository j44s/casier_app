"use client";

import type * as React from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Card } from "@casier/ui/components/card";
import { cn } from "@casier/ui/lib/utils";

/*
 * Briques communes des graphiques : couleurs (rôles), apparition animée, nombres qui défilent,
 * taille du conteneur, cartes, légendes, infobulles et tableaux pour lecteurs d'écran.
 *
 * Couleurs : palette catégorielle de référence, validée (ordre fixe, séparation pour les daltoniens) ;
 * le mode sombre a ses propres teintes. Quatre teintes claires sont sous 3:1 de contraste : chaque
 * graphique qui les utilise affiche ses valeurs (légende chiffrée) et propose un tableau de données.
 */
const VIZ_CSS = `
.viz-root {
  --s1: #257de0; --s2: #f47230; --s3: #00b894; --s4: #f2a600; --s5: #ee7fac; --s6: #008a17;
  --pos: #257de0; --neg: #ec4647; --zero: #c2c2c2;
  --good: #006c10; --bad: #dc3c3d;
  --seq-1: #cce3fd; --seq-2: #9dc8f7; --seq-3: #6aabf1; --seq-4: #338ced; --seq-5: #1b64be;
  --ord-1: #84b9f3; --ord-2: #338ced; --ord-3: #1b64be; --ord-4: #0e3d7e;
}
@media (prefers-color-scheme: dark) {
  .viz-root {
    --s1: #338ced; --s2: #e76624; --s3: #00a888; --s4: #d28e05; --s5: #e24d8b; --s6: #0aac23;
    --pos: #338ced; --neg: #eb6263; --zero: #474747;
    --good: #53c556; --bad: #eb6263;
    --seq-1: #0e3d7e; --seq-2: #1757ac; --seq-3: #2370cd; --seq-4: #519ced; --seq-5: #9dc8f7;
    --ord-1: #1757ac; --ord-2: #2370cd; --ord-3: #519ced; --ord-4: #9dc8f7;
  }
}
@media (prefers-reduced-motion: reduce) {
  .viz-root *, .viz-root *::before, .viz-root *::after { transition: none !important; animation: none !important; }
}
`;

export function VizRoot({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("viz-root", className)}>
      <style>{VIZ_CSS}</style>
      {children}
    </div>
  );
}

export const SERIES = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)", "var(--s6)"];

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Vrai une fois l'élément visible à l'écran (une seule fois) : déclenche l'animation d'entrée. */
export function useReveal<T extends Element>() {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          // Une image d'abord à l'état initial, pour que la transition ait lieu.
          requestAnimationFrame(() => setShown(true));
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, shown] as const;
}

/** Largeur du conteneur (graphiques dessinés au pixel près, sans déformation du texte). */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Nombre qui défile jusqu'à sa valeur (et d'une valeur à l'autre quand elle change). */
export function CountUp({
  value,
  format,
  start = true,
  duration = 1000,
}: {
  value: number;
  format: (n: number) => string;
  start?: boolean;
  duration?: number;
}) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (!start) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      from.current = value;
      return;
    }
    const origin = from.current;
    const t0 = performance.now();
    let frame = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = origin + (value - origin) * eased;
      setShown(v);
      from.current = v;
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, start, duration]);
  return <span className="tabular-nums">{format(Math.round(shown))}</span>;
}

/** Graduations « rondes » couvrant [min, max]. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  const span = max - min || Math.abs(max) || 1;
  const raw = span / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v));
  return ticks;
}

/** Barre verticale arrondie (4 px) du côté de la donnée, plate du côté de la ligne de base. */
export function barPath(x: number, y: number, w: number, h: number, down = false) {
  const r = Math.min(4, w / 2, Math.abs(h));
  if (h <= 0) return "";
  if (!down)
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  return `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`;
}

export function ChartCard({
  title,
  subtitle,
  action,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn("min-w-0 gap-4 px-5 py-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="grid gap-0.5">
          <h2 className="font-semibold">{title}</h2>
          {subtitle && <p className="text-muted-foreground text-xs">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

/** Infobulle positionnée dans le conteneur (relatif) du graphique. */
export function ChartTooltip({
  x,
  y,
  title,
  rows,
  containerWidth,
}: {
  x: number;
  y: number;
  title: string;
  rows: { label: string; value: string; color?: string }[];
  containerWidth: number;
}) {
  const flip = x > containerWidth - 180;
  return (
    <div
      role="presentation"
      className="bg-popover text-popover-foreground pointer-events-none absolute z-10 grid min-w-36 gap-1 rounded-lg border px-3 py-2 text-xs shadow-lg"
      style={{ left: x, top: y, transform: `translate(${flip ? "calc(-100% - 12px)" : "12px"}, -50%)` }}
    >
      <p className="font-medium">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground flex items-center gap-1.5">
            {r.color && <span className="size-2 rounded-sm" style={{ background: r.color }} />}
            {r.label}
          </span>
          <span className="font-medium tabular-nums">{r.value}</span>
        </p>
      ))}
    </div>
  );
}

/** Les données du graphique en tableau, pour les lecteurs d'écran. */
export function SrTable({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) =>
              j === 0 ? (
                <th key={j} scope="row">
                  {c}
                </th>
              ) : (
                <td key={j}>{c}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
