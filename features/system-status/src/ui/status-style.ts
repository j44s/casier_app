import { AlertTriangle, Gauge, RefreshCw, WifiOff, Wrench, type LucideIcon } from "lucide-react";

import type { StatusKind } from "../domain/status";

type StatusVisual = {
  icon: LucideIcon;
  pillClass: string;
  iconBadgeClass: string;
  surfaceClass: string;
  dotClass: string;
};

/** Styles visuels par type d'alerte (jetons sémantiques alignés sur StatusBadge). */
export const STATUS_VISUAL: Record<StatusKind, StatusVisual> = {
  offline: {
    icon: WifiOff,
    pillClass: "border-rose-500/40 bg-rose-600 text-white hover:bg-rose-700",
    iconBadgeClass: "bg-rose-600 text-white",
    surfaceClass: "border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-400",
    dotClass: "bg-rose-500",
  },
  maintenance: {
    icon: Wrench,
    pillClass: "border-amber-400/50 bg-amber-500 text-amber-950 hover:bg-amber-600",
    iconBadgeClass: "bg-amber-500 text-amber-950",
    surfaceClass: "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-400",
    dotClass: "bg-amber-500",
  },
  incident: {
    icon: AlertTriangle,
    pillClass: "border-rose-500/40 bg-rose-600 text-white hover:bg-rose-700",
    iconBadgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-400",
    surfaceClass: "border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-400",
    dotClass: "bg-rose-500",
  },
  degraded: {
    icon: Gauge,
    pillClass: "border-amber-400/50 bg-amber-500 text-amber-950 hover:bg-amber-600",
    iconBadgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    surfaceClass: "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-400",
    dotClass: "bg-amber-500",
  },
  updating: {
    icon: RefreshCw,
    pillClass: "border-sky-500/40 bg-sky-600 text-white hover:bg-sky-700",
    iconBadgeClass: "bg-sky-600 text-white",
    surfaceClass: "border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-400",
    dotClass: "bg-sky-500",
  },
};

const SERVICE_KEYS = {
  api: "services.api",
  auth: "services.auth",
  documents: "services.documents",
  cashJournal: "services.cashJournal",
  "journal-caisse": "services.cashJournal",
  mail: "services.mail",
} as const;

type ServiceTranslator = (key: (typeof SERVICE_KEYS)[keyof typeof SERVICE_KEYS]) => string;

/** Traduit un identifiant de service connu, sinon retourne la valeur brute. */
export function resolveServiceLabel(service: string | undefined, t: ServiceTranslator): string | null {
  if (!service) return null;
  const key = SERVICE_KEYS[service as keyof typeof SERVICE_KEYS];
  return key ? t(key) : service;
}
