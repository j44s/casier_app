import { initialsOf } from "@casier/ui/components/initials";
import { cn } from "@casier/ui/lib/utils";

import type { Contact } from "../domain/conversation";

/** Initiales du contact du cabinet, sur sa teinte. */
export function ContactAvatar({ contact, className }: { contact: Contact; className?: string }) {
  const initials = initialsOf(contact.name);
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-white",
        className,
      )}
      style={{ background: `oklch(0.55 0.15 ${contact.hue})` }}
    >
      {initials}
    </span>
  );
}
