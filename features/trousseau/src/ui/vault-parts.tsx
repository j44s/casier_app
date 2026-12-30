"use client";

import { hueOf } from "@casier/ui/components/initials";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { domainOf, strengthOf } from "../domain/password";

/** Palette des vignettes de sites (plus large que celle des initiales de personnes). */
const SITE_HUES = [264, 220, 190, 160, 140, 75, 35, 15, 350, 310];

/** Vignette du site : initiale sur une couleur stable tirée du domaine. */
export function SiteAvatar({ site, url, className }: { site: string; url: string; className?: string }) {
  const hue = hueOf(domainOf(url) || site, SITE_HUES);
  return (
    <span
      aria-hidden
      className={cn("grid size-9 shrink-0 place-items-center rounded-lg text-sm font-bold text-white", className)}
      style={{
        background: `linear-gradient(135deg, oklch(0.62 0.14 ${hue}), oklch(0.5 0.15 ${hue + 25}))`,
      }}
    >
      {(site.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

/** Jauge de force en 4 segments. */
export function StrengthMeter({ password, showLabel = true }: { password: string; showLabel?: boolean }) {
  const { t } = useTranslation("trousseau");
  const s = strengthOf(password);
  const label = t(`strength.${s.level}`);
  return (
    <span className="flex items-center gap-2" title={t("strength.label", { level: label })}>
      <span className="flex gap-0.5" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn("h-1.5 w-4 rounded-full transition-colors", {
              [s.bar]: password && i <= Math.max(1, s.score),
              "bg-muted": !(password && i <= Math.max(1, s.score)),
            })}
          />
        ))}
      </span>
      {showLabel && (
        <span className={cn("text-xs font-medium", { [s.tone]: password, "text-muted-foreground": !password })}>
          {password ? label : "—"}
        </span>
      )}
    </span>
  );
}

/** Compteur de caractères « 12/50 », orange à l'approche de la limite. */
export function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span
      className={cn("text-xs tabular-nums", {
        "text-amber-600": value.length >= max,
        "text-muted-foreground": value.length < max,
      })}
    >
      {value.length}/{max}
    </span>
  );
}
