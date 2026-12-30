/*
 * Règles métier pures des alertes système (aucune dépendance React, Next ou navigateur).
 * Les libellés affichés proviennent de `src/i18n/` à partir de `kind` (ADR 0009).
 */

export const STATUS_KINDS = ["offline", "maintenance", "incident", "degraded", "updating"] as const;
export type StatusKind = (typeof STATUS_KINDS)[number];

export const STATUS_ACTIONS = ["retry", "reload"] as const;
export type StatusAction = (typeof STATUS_ACTIONS)[number];

export type SystemNotice = {
  id: string;
  kind: StatusKind;
  /** Texte dynamique optionnel (ex. renvoyé par le serveur) qui remplace le libellé par défaut. */
  title?: string;
  /** Détail dynamique optionnel qui remplace la description par défaut. */
  message?: string;
  /** Identifiant de service concerné (ex. `documents`, `api`, `journal-caisse`). */
  service?: string;
  /** Horodatage ISO de début d'événement, utilisé pour le tri à priorité égale et l'affichage. */
  startedAt?: string;
  /** Si `false`, l'alerte ne peut pas être masquée. Par défaut : `false` pour `offline`/`maintenance`, `true` sinon. */
  dismissible?: boolean;
  /** Action principale suggérée à l'utilisateur. */
  action?: StatusAction;
};

/** Ordre de gravité : plus petit = plus prioritaire. */
const STATUS_PRIORITY: Record<StatusKind, number> = {
  offline: 0,
  maintenance: 1,
  incident: 2,
  degraded: 3,
  updating: 4,
};

const OFFLINE_NOTICE_ID = "system.offline";

/** Indique si une alerte est bloquante (non masquable par défaut). */
export function isBlockingNotice(notice: SystemNotice): boolean {
  return notice.kind === "offline" || notice.kind === "maintenance";
}

/**
 * Option D (hybride) : les alertes globales (`offline`, `maintenance`, `updating`) s'affichent dans la pilule
 * flottante (Dynamic Island) ; les incidents et dégradations de service passent par le header et un encart local.
 */
export function isIslandNotice(notice: SystemNotice): boolean {
  return notice.kind === "offline" || notice.kind === "maintenance" || notice.kind === "updating";
}

/** Indique si l'utilisateur peut masquer temporairement l'alerte. */
export function canDismissNotice(notice: SystemNotice): boolean {
  if (isBlockingNotice(notice)) return false;
  return notice.dismissible ?? true;
}

/** Indique si l'alerte correspond à la coupure réseau réelle détectée par le navigateur. */
export function isOfflineNotice(notice: SystemNotice): boolean {
  return notice.id === OFFLINE_NOTICE_ID;
}

/** Construit l'alerte synthétique de perte de connexion réseau. */
export function createOfflineNotice(): SystemNotice {
  return {
    id: OFFLINE_NOTICE_ID,
    kind: "offline",
    dismissible: false,
    action: "retry",
  };
}

/** Trie les alertes par priorité croissante puis par date de début décroissante. */
export function sortNotices(notices: readonly SystemNotice[]): SystemNotice[] {
  return [...notices].sort((a, b) => {
    const byPriority = STATUS_PRIORITY[a.kind] - STATUS_PRIORITY[b.kind];
    if (byPriority !== 0) return byPriority;
    return (b.startedAt ?? "").localeCompare(a.startedAt ?? "");
  });
}

/** Filtre les alertes visibles en conservant toujours celles qui ne sont pas masquables. */
export function visibleNotices(notices: readonly SystemNotice[], dismissedIds: readonly string[]): SystemNotice[] {
  if (!dismissedIds.length) return [...notices];
  const dismissed = new Set(dismissedIds);
  return notices.filter((notice) => !canDismissNotice(notice) || !dismissed.has(notice.id));
}

/** Retourne l'alerte principale (plus forte priorité) parmi celles non masquées. */
export function pickPrimaryNotice(
  notices: readonly SystemNotice[],
  dismissedIds: readonly string[] = [],
): SystemNotice | null {
  return visibleNotices(sortNotices(notices), dismissedIds)[0] ?? null;
}
