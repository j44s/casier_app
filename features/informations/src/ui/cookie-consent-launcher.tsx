"use client";

import { Check, Cookie, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useCookieConsent } from "../application/use-cookie-consent";
// Types des textes de l'écran, aussi quand ce composant est compilé depuis un autre paquet (écran de connexion).
import type {} from "../i18n/messages";

const noopSubscribe = () => () => {};

/** Diamètre de la pastille fermée (px). */
const BUBBLE = 52;
/** Largeur de la carte ouverte (aussi celle du contenu, pour qu'il ne se réorganise pas pendant l'animation). */
const CARD_WIDTH = "min(24rem, calc(100vw - 2rem))";
/** Pastille de l'icône dans la carte ouverte : position et taille (px). */
const CHIP = { inset: 16, size: 36 };
/** Courbe et durée de la transformation (ms). */
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const DURATION = 500;

type Phase = "closed" | "open" | "done" | "leaving";

/**
 * Demande de consentement aux cookies (écran de connexion), en bas à droite. Un seul élément qui se transforme :
 * - fermé : une pastille ronde avec un cookie (halo qui pulse trois fois à l'arrivée) ;
 * - ouvert : la pastille s'agrandit en carte, le cookie glisse dans l'en-tête, puis le texte et les boutons
 *   apparaissent ; la croix (ou Échap) la referme en pastille ;
 * - après un choix : la carte se replie, le cookie devient une coche (la confirmation : pas de message, qui
 *   recouvrirait la pastille), puis la pastille disparaît. Après un refus,
 *   elle revient aussitôt en pastille fermée, pour pouvoir accepter plus tard.
 * Visible tant que la mesure d'audience n'est pas acceptée (aucun choix, ou refus) ; rien une fois acceptée.
 */
export function CookieConsentLauncher() {
  const { t } = useTranslation(["informations", "common"]);
  const { consent, acceptAll, refuseAll } = useCookieConsent();
  const [phase, setPhase] = useState<Phase>("closed");
  const [height, setHeight] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLButtonElement>(null);
  const firstActionRef = useRef<HTMLButtonElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** Refermée par l'utilisateur : le focus revient sur la pastille (pas au premier affichage). */
  const closedByUser = useRef(false);
  // Le choix enregistré n'est connu qu'après l'hydratation : rien avant, pour ne pas faire clignoter la pastille.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const open = phase === "open";

  // Hauteur de la carte ouverte = celle du contenu (mesuré à sa largeur finale, même replié).
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const measure = () => setHeight(el.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [hydrated, consent]);

  useEffect(() => {
    if (open) firstActionRef.current?.focus({ preventScroll: true });
    else if (phase === "closed" && closedByUser.current) bubbleRef.current?.focus();
  }, [open, phase]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  if (!hydrated || consent?.audience) return null;

  const close = () => {
    closedByUser.current = true;
    setPhase("closed");
  };
  const decide = (accept: boolean) => {
    setPhase("done");
    timers.current.push(
      setTimeout(() => setPhase("leaving"), DURATION + 350),
      setTimeout(
        () => {
          if (accept) acceptAll();
          else refuseAll();
          // Refus : la pastille reste proposée (elle regrandit depuis son état réduit) ; acceptation : plus rien.
          if (!accept) {
            closedByUser.current = false;
            setPhase("closed");
          }
        },
        DURATION * 2 + 350,
      ),
    );
  };

  const chip = open ? CHIP : { inset: 0, size: BUBBLE };
  const transition = (props: string) =>
    props
      .split(",")
      .map((p) => `${p} ${DURATION}ms ${EASE}`)
      .join(", ");

  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      {/* Halo, sous la pastille fermée : pulse trois fois pour attirer l'œil, puis s'arrête. */}
      {phase === "closed" && (
        <span
          aria-hidden
          style={{ width: BUBBLE, height: BUBBLE }}
          className="bg-primary absolute right-0 bottom-0 animate-ping rounded-full opacity-30 [animation-iteration-count:3] motion-reduce:hidden"
        />
      )}

      <div
        role={open ? "dialog" : undefined}
        aria-labelledby={open ? "cookie-consent-title" : undefined}
        aria-describedby={open ? "cookie-consent-text" : undefined}
        onKeyDown={(e) => open && e.key === "Escape" && close()}
        style={{
          width: open ? CARD_WIDTH : BUBBLE,
          height: open ? height : BUBBLE,
          borderRadius: open ? 20 : BUBBLE / 2,
          transition: transition("width,height,border-radius,background-color,border-color,box-shadow,scale,opacity"),
        }}
        className={cn(
          "group animate-in fade-in-0 zoom-in-50 relative origin-bottom-right overflow-hidden border shadow-lg duration-500 motion-reduce:transition-none!",
          { "bg-popover text-popover-foreground shadow-2xl": open, "bg-primary border-transparent": !open },
          phase === "closed" && "hover:scale-105 active:scale-95",
          phase === "leaving" && "scale-0 opacity-0",
        )}
      >
        {/* Pastille de l'icône : remplit le rond fermé, puis glisse en haut à gauche de la carte. */}
        <span
          aria-hidden
          style={{
            top: chip.inset,
            left: chip.inset,
            width: chip.size,
            height: chip.size,
            transition: transition("top,left,width,height,background-color,color"),
          }}
          className={cn(
            "pointer-events-none absolute z-10 grid place-items-center rounded-full motion-reduce:transition-none!",
            { "bg-primary/10 text-primary": open, "text-primary-foreground bg-transparent": !open },
          )}
        >
          {phase === "done" || phase === "leaving" ? (
            <Check key="check" className="animate-in zoom-in-50 spin-in-45 size-6 duration-300" />
          ) : (
            <Cookie
              key="cookie"
              className={cn(
                "transition-transform duration-500",
                { "size-5 rotate-0": open, "size-6 -rotate-12": !open },
                phase === "closed" && "group-hover:rotate-0",
              )}
            />
          )}
        </span>

        {/* Pastille fermée : tout le rond est le bouton d'ouverture. */}
        {phase === "closed" && (
          <button
            ref={bubbleRef}
            type="button"
            aria-label={t("consent.open")}
            aria-haspopup="dialog"
            aria-expanded={false}
            onClick={() => setPhase("open")}
            className="focus-visible:ring-ring/50 absolute inset-0 z-20 rounded-full outline-none focus-visible:ring-3"
          />
        )}

        {/* Contenu de la carte, toujours à sa largeur finale : il apparaît une fois la carte presque ouverte. */}
        <div
          ref={contentRef}
          inert={!open}
          style={{
            width: CARD_WIDTH,
            transition: open
              ? `opacity 250ms ease-out ${DURATION * 0.5}ms, translate 250ms ease-out ${DURATION * 0.5}ms`
              : "opacity 120ms ease-in, translate 120ms ease-in",
          }}
          className={cn("absolute top-0 left-0 p-5 motion-reduce:transition-none!", {
            "translate-y-0 opacity-100": open,
            "translate-y-1 opacity-0": !open,
          })}
        >
          <div className="flex min-h-9 items-center gap-3 pr-8 pl-12">
            <h2 id="cookie-consent-title" className="text-sm font-semibold">
              {t("consent.title")}
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-3 right-3"
            aria-label={t("consent.close")}
            onClick={close}
          >
            <X />
          </Button>
          <p id="cookie-consent-text" className="text-muted-foreground mt-3 text-sm leading-relaxed">
            {t("consent.text")}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button ref={firstActionRef} variant="outline" onClick={() => decide(false)}>
              {t("cookies.settings.refuseAll")}
            </Button>
            <Button onClick={() => decide(true)}>{t("cookies.settings.acceptAll")}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
