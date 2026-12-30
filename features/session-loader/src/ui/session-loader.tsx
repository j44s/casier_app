"use client";

import { Check, Loader2, LogOut, TimerOff } from "lucide-react";
import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { cn } from "@casier/ui/lib/utils";

import { useFrozenTranslation } from "./use-frozen-translation";

/** Une étape de la séquence : un message, et éventuellement un vrai travail à faire pendant qu'il s'affiche. */
export type LoaderStep = {
  label: string;
  /** Travail réel (ouvrir la session, précharger des données…) : la séquence l'attend avant de passer à la suite. */
  run?: () => unknown;
  /** Durée minimale d'affichage, en millisecondes (700 par défaut). */
  ms?: number;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Écran de transition plein écran (connexion, déconnexion, session expirée) : les messages apparaissent un à un,
 * chacun passe de « en cours » à « fait », puis `onDone` est appelé après `holdMs`.
 * Les étapes sont lues une seule fois, au montage.
 */
export function SessionLoader({
  tone,
  title,
  subtitle,
  steps,
  doneLabel,
  holdMs = 800,
  footer,
  onDone,
}: {
  tone: "in" | "out" | "expired";
  title: string;
  subtitle: string;
  steps: LoaderStep[];
  /** Message final, une fois toutes les étapes faites. */
  doneLabel: string;
  /** Pause sur l'écran final avant `onDone`, en millisecondes (800 par défaut). */
  holdMs?: number;
  /** Contenu sous la séquence, une fois toutes les étapes faites (compte à rebours, bouton…). */
  footer?: React.ReactNode;
  onDone: () => void;
}) {
  const { t } = useFrozenTranslation();
  const [current, setCurrent] = useState(0);
  const finished = current >= steps.length;
  const sequence = useRef(steps);
  // Avec un pied de page (à lire), la pause finale n'est pas accélérée en mouvement réduit.
  const hold = useRef({ ms: holdMs, readable: Boolean(footer) });
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    let cancelled = false;
    // Mouvement réduit : même séquence, en accéléré.
    const speed = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.3 : 1;
    void (async () => {
      const list = sequence.current;
      for (let i = 0; i < list.length; i++) {
        if (cancelled) return;
        setCurrent(i);
        const { run, ms = 700 } = list[i];
        // Une étape qui échoue ne bloque pas la transition.
        await Promise.all([
          Promise.resolve()
            .then(run)
            .catch(() => undefined),
          wait(ms * speed),
        ]);
      }
      if (cancelled) return;
      setCurrent(list.length);
      await wait(hold.current.readable ? hold.current.ms : hold.current.ms * speed);
      if (!cancelled) done.current();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const total = steps.length;
  const progress = finished ? 100 : Math.round(((current + 0.5) / total) * 100);

  return createPortal(
    <div
      className="bg-background animate-in fade-in-0 fixed inset-0 z-[100] grid place-items-center overflow-hidden duration-300"
      role="status"
      aria-live="polite"
      aria-busy={!finished}
    >
      {/* Halo discret derrière le contenu. */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-1/2 left-1/2 size-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-3xl transition-colors duration-700",
          {
            "bg-emerald-500/10": finished,
            "bg-primary/10": !finished && tone === "in",
            "bg-amber-500/15": !finished && tone !== "in" && tone === "expired",
            "bg-muted-foreground/10": !finished && tone !== "in" && tone !== "expired",
          },
        )}
      />

      <div className="relative w-full max-w-sm px-6">
        <div className="flex flex-col items-center text-center">
          {/* Logo entouré d'un anneau qui tourne, remplacé par une coche à la fin. */}
          <div className="relative mb-6 grid size-20 place-items-center">
            <span
              aria-hidden
              className={cn(
                "absolute inset-0 rounded-full border-2 border-transparent transition-opacity duration-500",
                {
                  "opacity-0": finished,
                  "animate-spin border-t-amber-500 border-r-amber-500/40 [animation-duration:1.1s]":
                    !finished && tone === "expired",
                  "border-t-primary border-r-primary/40 animate-spin [animation-duration:1.1s]":
                    !finished && tone !== "expired",
                },
              )}
            />
            <span
              aria-hidden
              className={cn("absolute inset-2 rounded-full transition-colors duration-500", {
                "bg-emerald-500/15": finished,
                "bg-amber-500/15": !finished && tone === "expired",
                "bg-muted": !finished && tone !== "expired",
              })}
            />
            {finished ? (
              <Check
                key="done"
                className="animate-in zoom-in-50 fade-in-0 relative size-8 text-emerald-600 duration-300 dark:text-emerald-400"
              />
            ) : tone === "in" ? (
              <span className="bg-primary text-primary-foreground relative grid size-9 place-items-center rounded-lg text-base font-bold">
                C
              </span>
            ) : tone === "expired" ? (
              <TimerOff className="relative size-7 text-amber-600 dark:text-amber-400" />
            ) : (
              <LogOut className="text-muted-foreground relative size-7" />
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-balance">{title}</h1>
          <p className="text-muted-foreground mt-1.5 text-sm">{subtitle}</p>
        </div>

        <div
          className="bg-muted mt-8 h-1.5 overflow-hidden rounded-full"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className={cn("h-full rounded-full transition-[width,background-color] duration-700 ease-out", {
              "bg-emerald-500": finished,
              "bg-amber-500": !finished && tone === "expired",
              "bg-primary": !finished && tone !== "expired",
            })}
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-muted-foreground mt-2 text-right text-xs tabular-nums">
          {finished ? t("common:actions.done") : t("progress", { current: current + 1, total })}
        </p>

        {/* La séquence : chaque message apparaît à son tour. */}
        <ol className="mt-4 grid gap-2.5 text-sm">
          {steps.slice(0, Math.min(current + 1, total)).map((s, i) => {
            const active = i === current && !finished;
            return (
              <li
                key={s.label}
                className="animate-in fade-in-0 slide-in-from-bottom-2 flex items-center gap-2.5 duration-300"
              >
                <span
                  className={cn("grid size-5 shrink-0 place-items-center rounded-full transition-colors duration-300", {
                    "text-amber-600 dark:text-amber-400": active && tone === "expired",
                    "text-primary": active && tone !== "expired",
                    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400": !active,
                  })}
                >
                  {active ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-3" />}
                </span>
                <span
                  className={cn("transition-colors duration-300", {
                    "font-medium": active,
                    "text-muted-foreground": !active,
                  })}
                >
                  {s.label}
                  {active && "…"}
                </span>
              </li>
            );
          })}
          {finished && (
            <li className="animate-in fade-in-0 slide-in-from-bottom-2 flex items-center gap-2.5 font-semibold duration-300">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
                <Check className="size-3" />
              </span>
              {doneLabel}
            </li>
          )}
        </ol>

        {finished && footer && (
          <div className="animate-in fade-in-0 slide-in-from-bottom-2 mt-6 duration-500">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}
