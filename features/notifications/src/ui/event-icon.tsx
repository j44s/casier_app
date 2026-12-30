import {
  BadgeEuro,
  CalendarClock,
  CircleCheck,
  FileUp,
  HardDrive,
  Landmark,
  type LucideIcon,
  MessageSquareText,
  MessagesSquare,
  Newspaper,
  PenLine,
  Receipt,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

import { cn } from "@casier/ui/lib/utils";

import type { EventType } from "../domain/notification";

/** Icône et couleur de chaque type d'événement (le libellé est dans domain/notification.ts). */
const EVENT_STYLE: Record<EventType, { icon: LucideIcon; tone: string }> = {
  depot: { icon: FileUp, tone: "bg-sky-500/15 text-sky-600 dark:text-sky-400" },
  partage: { icon: Users, tone: "bg-violet-500/15 text-violet-600 dark:text-violet-400" },
  import: { icon: CircleCheck, tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  signature: { icon: PenLine, tone: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400" },
  echeance: { icon: CalendarClock, tone: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  paie: { icon: Wallet, tone: "bg-teal-500/15 text-teal-600 dark:text-teal-400" },
  stockage: { icon: HardDrive, tone: "bg-orange-500/15 text-orange-600 dark:text-orange-400" },
  securite: { icon: ShieldCheck, tone: "bg-muted text-muted-foreground" },
  message: { icon: MessagesSquare, tone: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400" },
  "message-client": { icon: MessageSquareText, tone: "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400" },
  actualite: { icon: Newspaper, tone: "bg-lime-500/15 text-lime-700 dark:text-lime-400" },
  paiement: { icon: BadgeEuro, tone: "bg-green-500/15 text-green-700 dark:text-green-400" },
  banque: { icon: Landmark, tone: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
  justificatif: { icon: Receipt, tone: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400" },
};

/** Icône du type d'événement d'une notification. */
export function EventIcon({ type, className }: { type: EventType; className?: string }) {
  const { icon: Icon, tone } = EVENT_STYLE[type];
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", tone, className)}>
      <Icon className="size-4" />
    </span>
  );
}
