"use client";

import { ChevronDown, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Button } from "@casier/ui/components/button";
import { cn } from "@casier/ui/lib/utils";

import { useNoticeCopy } from "../application/use-notice-copy";
import { useSystemStatus } from "../application/use-system-status";
import { canDismissNotice, isBlockingNotice, isIslandNotice } from "../domain/status";
import { resolveServiceLabel, STATUS_VISUAL } from "./status-style";

/** Hauteur de la pilule fermée (px). Centrée verticalement dans la barre d'application h-14 (56 px → top 11 px). */
const PILL_HEIGHT = 34;
/** Largeur de la carte ouverte (aussi celle du contenu, pour qu'il ne se réorganise pas pendant l'animation). */
const CARD_WIDTH = "min(23rem, calc(100vw - 1.5rem))";
/** Pastille de l'icône dans la carte ouverte : position et taille (px). */
const CHIP_OPEN = { inset: 16, size: 36 };
/** Pastille de l'icône dans la pilule fermée : position et taille (px). */
const CHIP_CLOSED = { inset: 0, size: PILL_HEIGHT };
/** Courbe et durée de la transformation (alignées sur CookieConsentLauncher). */
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const DURATION = 500;

const buildTransition = (props: string) =>
  props
    .split(",")
    .map((p) => `${p} ${DURATION}ms ${EASE}`)
    .join(", ");

type Phase = "closed" | "open" | "leaving";

/**
 * Option D — Pilule flottante (Dynamic Island) animée pour les états globaux :
 * perte de réseau, maintenance en cours ou mise à jour disponible.
 * Un seul élément qui se transforme sur le modèle de CookieConsentLauncher.
 */
export function SystemStatusIsland() {
  const { notices, dismiss, recheckConnection, reload } = useSystemStatus();
  const { t, getNoticeCopy } = useNoticeCopy();
  const [phase, setPhase] = useState<Phase>("closed");
  const [pillWidth, setPillWidth] = useState<number | null>(null);
  const [cardHeight, setCardHeight] = useState(0);
  const pillRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closedByUser = useRef(false);

  const current = notices.find(isIslandNotice) ?? null;
  const noticeId = current?.id ?? null;
  const open = phase === "open";
  const leaving = phase === "leaving";

  // Mesure exacte de la pilule fermée et de la carte ouverte (y compris si le texte ou l'alerte change).
  useLayoutEffect(() => {
    const pill = pillRef.current;
    const content = contentRef.current;
    if (!pill && !content) return;
    const measure = () => {
      // +2 px pour compenser la bordure gauche/droite (1 px chacune) en box-sizing: border-box.
      if (pill) setPillWidth(Math.ceil(pill.offsetWidth) + 2);
      if (content) setCardHeight(Math.ceil(content.offsetHeight));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (pill) observer.observe(pill);
    if (content) observer.observe(content);
    return () => observer.disconnect();
  }, [noticeId]);

  useEffect(() => {
    if (open) closeRef.current?.focus({ preventScroll: true });
    else if (phase === "closed" && closedByUser.current) triggerRef.current?.focus({ preventScroll: true });
  }, [open, phase]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closedByUser.current = true;
        setPhase("closed");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Réinitialise la phase si toutes les alertes globales disparaissent.
  useEffect(() => {
    if (!noticeId) {
      closedByUser.current = false;
      setPhase("closed");
    }
  }, [noticeId]);

  useEffect(
    () => () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    },
    [],
  );

  if (!current) return null;

  const visual = STATUS_VISUAL[current.kind];
  const Icon = visual.icon;
  const copy = getNoticeCopy(current);
  const service = resolveServiceLabel(current.service, t);
  const blocking = isBlockingNotice(current);
  const dismissible = canDismissNotice(current);
  const runAction = current.action === "reload" ? reload : recheckConnection;
  const chip = open ? CHIP_OPEN : CHIP_CLOSED;

  const close = () => {
    closedByUser.current = true;
    setPhase("closed");
  };

  const handleDismiss = () => {
    closedByUser.current = false;
    setPhase("leaving");
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => {
      dismiss(current.id);
      setPhase("closed");
    }, DURATION * 0.7);
  };

  return (
    <div
      role={blocking ? "alert" : "status"}
      aria-live={blocking ? "assertive" : "polite"}
      className="print:hidden pointer-events-none absolute top-[11px] left-1/2 z-30 -translate-x-1/2"
    >
      {/* Halo discret au montage pour les alertes bloquantes (3 pulsations puis arrêt). */}
      {phase === "closed" && blocking && pillWidth !== null ? (
        <span
          aria-hidden
          style={{ width: pillWidth, height: PILL_HEIGHT }}
          className={cn(
            "pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 animate-ping rounded-full opacity-25 [animation-iteration-count:3] motion-reduce:hidden",
            visual.dotClass,
          )}
        />
      ) : null}

      <div
        style={{
          width: open ? CARD_WIDTH : (pillWidth ?? "auto"),
          height: open ? cardHeight : PILL_HEIGHT,
          borderRadius: open ? 20 : PILL_HEIGHT / 2,
          transition: buildTransition(
            "width,height,border-radius,background-color,border-color,box-shadow,scale,opacity",
          ),
        }}
        className={cn(
          "group pointer-events-auto animate-in fade-in-0 zoom-in-75 relative origin-top overflow-hidden border duration-500 motion-reduce:transition-none!",
          {
            "bg-popover text-popover-foreground border-border shadow-2xl": open,
            "shadow-md": !open,
            "hover:scale-[1.03] active:scale-[0.98]": phase === "closed",
            "scale-90 opacity-0": leaving,
          },
          !open && visual.pillClass,
        )}
      >
        {/* Pastille de l'icône : ancrée à gauche en pilule, glisse en haut à gauche de la carte ouverte. */}
        <span
          aria-hidden
          style={{
            top: chip.inset,
            left: chip.inset,
            width: chip.size,
            height: chip.size,
            transition: buildTransition("top,left,width,height,background-color,color"),
          }}
          className={cn(
            "pointer-events-none absolute z-10 grid place-items-center rounded-full motion-reduce:transition-none!",
            {
              "bg-transparent text-current": !open,
            },
            open && visual.iconBadgeClass,
          )}
        >
          <Icon
            className={cn("transition-transform duration-500", {
              "size-4 scale-100": open,
              "size-3.5 scale-100": !open,
            })}
          />
        </span>

        {/* Contenu de la pilule fermée (mesuré pour animer exactement vers la largeur du libellé). */}
        <div
          ref={pillRef}
          aria-hidden={open}
          style={{
            height: PILL_HEIGHT,
            transition: open ? "opacity 120ms ease-in" : `opacity 220ms ease-out ${DURATION * 0.45}ms`,
          }}
          className={cn(
            "pointer-events-none inline-flex w-max items-center gap-1.5 pr-2.5 pl-[30px] text-xs font-medium whitespace-nowrap motion-reduce:transition-none!",
            {
              "opacity-0": open,
              "opacity-100": !open,
            },
          )}
        >
          <span>{copy.label}</span>
          <ChevronDown className="size-3 shrink-0 opacity-80" aria-hidden />
        </div>

        {/* Bouton recouvrant toute la pilule fermée pour l'ouvrir au clic ou au clavier. */}
        {phase === "closed" ? (
          <button
            ref={triggerRef}
            type="button"
            aria-label={copy.label}
            aria-expanded={false}
            onClick={() => setPhase("open")}
            className="focus-visible:ring-ring/50 absolute inset-0 z-20 rounded-full outline-none focus-visible:ring-[3px]"
          />
        ) : null}

        {/* Contenu de la carte ouverte, toujours à sa largeur finale : apparaît une fois la carte presque dépliée. */}
        <div
          ref={contentRef}
          inert={!open}
          style={{
            width: CARD_WIDTH,
            transition: open
              ? `opacity 250ms ease-out ${DURATION * 0.5}ms, translate 250ms ease-out ${DURATION * 0.5}ms`
              : "opacity 120ms ease-in, translate 120ms ease-in",
          }}
          className={cn("absolute top-0 left-0 p-4 motion-reduce:transition-none!", {
            "translate-y-0 opacity-100": open,
            "-translate-y-1 opacity-0": !open,
          })}
        >
          <div className="flex min-h-9 items-center pr-8 pl-12">
            <div className="grid min-w-0 gap-0.5">
              <span className="text-sm leading-tight font-semibold">{copy.title}</span>
              {service ? <span className="text-muted-foreground text-xs">{service}</span> : null}
            </div>
          </div>

          <Button
            ref={closeRef}
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={close}
            aria-label={t("actions.hideDetails")}
            className="absolute top-3 right-3"
          >
            <X />
          </Button>

          <p className="text-muted-foreground mt-3 text-xs leading-relaxed">{copy.description}</p>

          {copy.actionLabel || dismissible ? (
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              {copy.actionLabel ? (
                <Button type="button" size="sm" variant="outline" onClick={runAction}>
                  {copy.actionLabel}
                </Button>
              ) : null}
              {dismissible ? (
                <Button type="button" size="sm" variant="ghost" onClick={handleDismiss}>
                  {t("actions.dismiss")}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
