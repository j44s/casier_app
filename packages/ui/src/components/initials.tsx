import { cn } from "../lib/utils";

const HUES = [264, 220, 175, 145, 75, 35, 350, 300];

/** Teinte (oklch) stable tirée d'un texte, choisie dans `hues` (palette des pastilles par défaut). */
export const hueOf = (s: string, hues: readonly number[] = HUES) =>
  hues[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % hues.length]!;

/** Deux premières initiales d'un nom, en majuscules (« jean  dupont » → « JD » ; espaces multiples ignorés). */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** Initiales sur fond coloré, teinte stable selon le nom. */
export function Initials({ name, className }: { name: string; className?: string }) {
  const initials = initialsOf(name);
  return (
    <span
      aria-hidden
      className={cn(
        "ring-background grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-white ring-2",
        className,
      )}
      style={{ background: `oklch(0.55 0.15 ${hueOf(name)})` }}
    >
      {initials}
    </span>
  );
}
