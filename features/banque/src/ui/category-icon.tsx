import {
  Banknote,
  CircleDashed,
  Fuel,
  HandCoins,
  Landmark,
  type LucideIcon,
  Package,
  Repeat,
  TrainFront,
  Users,
  Utensils,
} from "lucide-react";

import { cn } from "@casier/ui/lib/utils";

import type { Category } from "../domain/transaction";

const ICONS: Record<Category, { icon: LucideIcon; tone: string }> = {
  restaurant: { icon: Utensils, tone: "bg-orange-500/12 text-orange-600 dark:text-orange-400" },
  transport: { icon: TrainFront, tone: "bg-sky-500/12 text-sky-600 dark:text-sky-400" },
  carburant: { icon: Fuel, tone: "bg-amber-500/12 text-amber-600 dark:text-amber-400" },
  fournisseur: { icon: Package, tone: "bg-violet-500/12 text-violet-600 dark:text-violet-400" },
  client: { icon: HandCoins, tone: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400" },
  salaires: { icon: Users, tone: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400" },
  impots: { icon: Landmark, tone: "bg-rose-500/12 text-rose-600 dark:text-rose-400" },
  abonnement: { icon: Repeat, tone: "bg-teal-500/12 text-teal-600 dark:text-teal-400" },
  banque: { icon: Banknote, tone: "bg-zinc-500/12 text-zinc-600 dark:text-zinc-300" },
  autre: { icon: CircleDashed, tone: "bg-muted text-muted-foreground" },
};

/** Pastille de la catégorie d'une transaction. */
export function CategoryIcon({ category, className }: { category: Category; className?: string }) {
  const { icon: Icon, tone } = ICONS[category];
  return (
    <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-full", tone, className)}>
      <Icon className="size-4" />
    </span>
  );
}
