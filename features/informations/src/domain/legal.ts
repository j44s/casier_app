/*
 * Informations légales : onglets, structure des documents et consentement aux cookies. Pur : pas de React, pas de
 * stockage. Les textes sont dans `src/i18n/` (ADR 0009) ; ici, seulement des identifiants.
 */

/** Onglets, dans l'ordre (libellés : `tabs.<id>` ; ancre `#<id>` dans l'adresse). */
export const LEGAL_TABS = ["mentions", "cgu", "donnees", "cookies", "certifications"] as const;
export type LegalTab = (typeof LEGAL_TABS)[number];

export const DEFAULT_TAB: LegalTab = "mentions";

/** Onglet correspondant à une ancre d'adresse (`#cookies`), ou l'onglet par défaut. */
export const tabFromHash = (hash: string): LegalTab => LEGAL_TABS.find((id) => `#${id}` === hash) ?? DEFAULT_TAB;

/**
 * Bloc d'une section : un paragraphe (texte `<document>.<section>.<p>`) ou une liste à puces (un texte par élément,
 * `<document>.<section>.<élément>`).
 */
type LegalBlock = { p: string } | { list: readonly string[] };

/** Section d'un document : titre `<document>.<section>.title`, puis ses blocs. */
type LegalSection = { id: string; blocks: readonly LegalBlock[] };

/** Document rédigé dans l'application (les CGU sont externes, voir `CGU_URL`). */
export type LegalDocumentId = "mentions" | "donnees" | "cookies";

type LegalDocument = {
  /** Version affichée en tête du document. */
  version: string;
  /** Date de dernière mise à jour (AAAA-MM-JJ). */
  updatedAt: string;
  sections: readonly LegalSection[];
};

/** Contenu des documents (textes fictifs pour l'éditeur de démonstration « Casier »). */
export const LEGAL_DOCUMENTS: Record<LegalDocumentId, LegalDocument> = {
  mentions: {
    version: "3.1",
    updatedAt: "2026-11-02",
    sections: [
      {
        id: "editeur",
        blocks: [{ p: "p1" }, { list: ["company", "address", "registration", "contact"] }, { p: "p2" }],
      },
      { id: "hebergement", blocks: [{ p: "p1" }, { list: ["platform", "data"] }] },
      { id: "conception", blocks: [{ p: "p1" }] },
      { id: "propriete", blocks: [{ p: "p1" }, { p: "p2" }] },
      { id: "liens", blocks: [{ p: "p1" }] },
    ],
  },
  donnees: {
    version: "2.4",
    updatedAt: "2026-10-15",
    sections: [
      { id: "definitions", blocks: [{ p: "p1" }, { list: ["personal", "processing", "controller"] }] },
      { id: "responsable", blocks: [{ p: "p1" }] },
      {
        id: "finalites",
        blocks: [{ p: "p1" }, { list: ["account", "documents", "exchanges", "security", "support"] }],
      },
      { id: "bases", blocks: [{ list: ["contract", "legal", "interest", "consent"] }] },
      { id: "durees", blocks: [{ list: ["account", "documents", "logs", "cookies"] }] },
      { id: "destinataires", blocks: [{ p: "p1" }] },
      {
        id: "droits",
        blocks: [{ p: "p1" }, { list: ["access", "rectification", "erasure", "objection", "portability"] }],
      },
      { id: "contact", blocks: [{ p: "p1" }, { p: "p2" }] },
    ],
  },
  cookies: {
    version: "1.2",
    updatedAt: "2026-09-20",
    sections: [
      { id: "definition", blocks: [{ p: "p1" }] },
      { id: "utilisation", blocks: [{ list: ["necessary", "audience", "other"] }] },
      { id: "duree", blocks: [{ p: "p1" }] },
    ],
  },
};

/** Ancre d'une section dans la page (unique : les documents sont affichés côte à côte dans les onglets). */
export const sectionAnchor = (doc: LegalDocumentId, section: string) => `${doc}-${section}`;

/** Conditions générales d'utilisation : publiées sur un site externe, ouvert dans un nouvel onglet. */
export const CGU_URL = "https://www.kinexo.fr/my-cgu/";

/** Résumé des CGU affiché avant le lien (textes `cgu.points.<id>`). */
export const CGU_POINTS = ["access", "account", "content", "liability"] as const;
export const CGU_UPDATED_AT = "2026-06-01";

/* ---------- cookies ---------- */

/** Catégories de cookies : `required` est toujours actif, les autres demandent un consentement. */
export const COOKIE_CATEGORIES = [
  { id: "necessaires", required: true },
  { id: "audience", required: false },
] as const;
export type OptionalCookieCategory = Extract<(typeof COOKIE_CATEGORIES)[number], { required: false }>["id"];

/** Cookie du choix (lisible aussi par le serveur). */
export const CONSENT_COOKIE = "casier-cookie-consent";

/** Durée de conservation du choix : 13 mois (recommandation de la CNIL), annoncée dans la politique des cookies. */
export const CONSENT_MAX_AGE_DAYS = 395;

/** À augmenter quand la politique des cookies change : un choix enregistré pour une ancienne version est redemandé. */
const CONSENT_VERSION = 1;

export type Consent = {
  /** Mesure d'audience acceptée. */
  audience: boolean;
  /** Date du choix (ISO). */
  decidedAt: string;
  /** Version de la politique au moment du choix. */
  version: number;
};

/** Consentement enregistré, s'il est lisible et de la version en cours ; sinon `null` (aucun choix). */
export function parseConsent(stored: unknown): Consent | null {
  if (!stored || typeof stored !== "object") return null;
  const { audience, decidedAt, version } = stored as Partial<Consent>;
  if (typeof audience !== "boolean" || typeof decidedAt !== "string" || version !== CONSENT_VERSION) return null;
  return { audience, decidedAt, version };
}

/** Nouveau choix, daté. */
export const decideConsent = (choices: Record<OptionalCookieCategory, boolean>, now = new Date()): Consent => ({
  ...choices,
  decidedAt: now.toISOString(),
  version: CONSENT_VERSION,
});

/* ---------- certifications ---------- */

/** Certifications de l'application (données de démonstration ; textes `certifications.items.<id>`). */
export const CERTIFICATIONS = [
  { id: "iso27001", standard: "ISO/IEC 27001:2022", since: "2023-03-14", validUntil: "2027-03-13" },
  { id: "archivage", standard: "NF Z42-013", since: "2022-09-01", validUntil: "2027-08-31" },
  { id: "pdp", standard: "PDP", since: "2025-11-20", validUntil: "2028-11-19" },
] as const;
