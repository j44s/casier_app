import type { Label } from "../domain/email";
import { cn } from "@casier/ui/lib/utils";

/** Pastille de couleur d'un libellé. */
export function LabelDot({ hue, className }: { hue: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("size-2.5 shrink-0 rounded-full", className)}
      style={{ background: `oklch(0.62 0.15 ${hue})` }}
    />
  );
}

/** Libellé affiché sur un message. */
export function LabelChip({ label, className }: { label: Label; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center rounded px-1.5 py-px text-[11px] font-medium", className)}
      style={{
        background: `oklch(0.62 0.15 ${label.hue} / 0.14)`,
        color: `oklch(0.48 0.15 ${label.hue})`,
      }}
    >
      {label.name}
    </span>
  );
}
