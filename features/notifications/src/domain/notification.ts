/** Notifications : types d'événements, modèle et règles pures (droits, état lu / supprimé enregistré). */
import { companyById } from "@casier/core/companies";
import type { ServiceId } from "@casier/core/services";

export const EVENT_TYPES = [
  "depot",
  "partage",
  "import",
  "signature",
  "echeance",
  "paie",
  "stockage",
  "securite",
  "message",
  "message-client",
  "actualite",
  "paiement",
  "banque",
  "justificatif",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/**
 * Service dont dépend chaque type de notification (`null` : toujours reçue).
 * Sans accès au service, ses notifications ne sont ni affichées ni proposées dans les préférences.
 */
const EVENT_SERVICE: Record<EventType, ServiceId | null> = {
  depot: "documents",
  partage: "documents",
  import: "depot",
  signature: "documents",
  echeance: null,
  paie: "documents",
  stockage: "documents",
  securite: null,
  message: "messagerie",
  "message-client": "messagerie-cabinet",
  actualite: "actualites",
  // Comptes bancaires : service réservé aux adhérents, donc ces notifications aussi.
  paiement: "banque",
  banque: "banque",
  justificatif: "banque",
};

/** Le type est-il reçu, compte tenu des services accessibles (`can` de `useServices`) ? */
export const eventAllowed = (type: EventType, can: (service: ServiceId) => boolean) => {
  const service = EVENT_SERVICE[type];
  return service === null || can(service);
};

/** Types dont la notification mène à un document. */
export const DOCUMENT_TYPES: ReadonlySet<EventType> = new Set(["depot", "import", "signature", "paie"]);

/** Types dont la notification mène aux comptes bancaires. */
export const BANK_TYPES: ReadonlySet<EventType> = new Set(["paiement", "banque", "justificatif"]);

/** Domaines (le libellé de chacun est traduit dans l'interface : `domains.<id>`). */
export const DOMAINS = ["comptabilite", "fiscal", "social", "juridique", "general"] as const;
export type Domain = (typeof DOMAINS)[number];

/** Valeur du filtre « Entreprise » pour les notifications du compte (sans entreprise, libellé `personal`). */
export const PERSONAL = "personnel";

export type AppNotification = {
  id: string;
  type: EventType;
  /** Entreprise concernée, ou null pour le compte personnel (sécurité…). */
  companyId: string | null;
  text: string;
  domain: Domain;
  /** Date ISO complète. */
  date: string;
  unread: boolean;
};

/** Nom de l'entreprise concernée, ou null pour le compte personnel (libellé traduit dans l'interface). */
export const companyName = (n: AppNotification) => companyById(n.companyId)?.name ?? null;
export const companyKey = (n: AppNotification) => n.companyId ?? PERSONAL;

/* ---------- état enregistré : lu / non lu et suppressions, par identifiant ---------- */

type Override = { unread?: boolean; deleted?: boolean };
export type Overrides = Record<string, Override>;

/** Notifications après application de l'état enregistré (supprimées retirées, lu / non lu). */
export const applyOverrides = (base: AppNotification[], overrides: Overrides): AppNotification[] =>
  base
    .filter((n) => !overrides[n.id]?.deleted)
    .map((n) => (overrides[n.id]?.unread === undefined ? n : { ...n, unread: overrides[n.id]!.unread! }));

/** Enregistre un changement pour plusieurs notifications. */
export function withOverride(overrides: Overrides, ids: Iterable<string>, change: Override): Overrides {
  const next = { ...overrides };
  for (const id of ids) next[id] = { ...next[id], ...change };
  return next;
}
