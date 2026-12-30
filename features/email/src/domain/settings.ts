/*
 * Réglages des e-mails : affichage, libellés, règles de tri, expéditeurs bloqués, signature et réponse automatique.
 * Code pur : les règles s'appliquent ici, l'enregistrement est dans infrastructure/.
 */
import { DEFAULT_LABELS, type Email, type Label } from "./email";
import { foldText } from "@casier/core/text";

export type ReadingPane = "right" | "none";
export type Density = "comfortable" | "compact";

/** Champ examiné par une règle (libellés traduits dans l'interface). */
export const RULE_FIELDS = ["from", "subject", "body", "any"] as const;
type RuleField = (typeof RULE_FIELDS)[number];

/** Règle de tri : appliquée aux messages qui arrivent (et, sur demande, à ceux déjà reçus). */
export type Rule = {
  id: string;
  enabled: boolean;
  field: RuleField;
  /** Texte recherché (sans tenir compte des majuscules ni des accents). */
  value: string;
  labelId: string | null;
  markRead: boolean;
  star: boolean;
  archive: boolean;
};

export type EmailSettings = {
  readingPane: ReadingPane;
  density: Density;
  snippets: boolean;
  labels: Label[];
  rules: Rule[];
  /** Adresses ou domaines (« @exemple.fr ») dont les messages vont dans Indésirables. */
  blocked: string[];
  signature: string;
  autoReply: { enabled: boolean; subject: string; message: string };
};

export const DEFAULT_SETTINGS: EmailSettings = {
  readingPane: "right",
  density: "comfortable",
  snippets: true,
  labels: DEFAULT_LABELS,
  rules: [
    {
      id: "r-cabinet",
      enabled: true,
      field: "from",
      value: "@cabinet-casier.fr",
      labelId: "cabinet",
      markRead: false,
      star: false,
      archive: false,
    },
    {
      id: "r-factures",
      enabled: true,
      field: "subject",
      value: "facture",
      labelId: "factures",
      markRead: false,
      star: false,
      archive: false,
    },
    {
      id: "r-banque",
      enabled: true,
      field: "from",
      value: "banque-horizon.fr",
      labelId: "banque",
      markRead: false,
      star: false,
      archive: false,
    },
    {
      id: "r-newsletter",
      enabled: false,
      field: "from",
      value: "echos-dirigeant.fr",
      labelId: null,
      markRead: true,
      star: false,
      archive: true,
    },
  ],
  blocked: ["@super-promo.biz"],
  signature: "",
  autoReply: {
    enabled: false,
    subject: "Absence",
    message: "Bonjour,\n\nJe suis actuellement absent(e) et je vous répondrai dès mon retour.\n\nCordialement",
  },
};

const fieldText = (email: Email, field: RuleField) => {
  const from = `${email.from.name} ${email.from.email}`;
  if (field === "from") return from;
  if (field === "subject") return email.subject;
  if (field === "body") return email.body;
  return `${from} ${email.subject} ${email.body}`;
};

export const ruleMatches = (rule: Rule, email: Email) =>
  rule.enabled &&
  rule.value.trim() !== "" &&
  foldText(fieldText(email, rule.field)).includes(foldText(rule.value.trim()));

const isBlocked = (blocked: string[], address: string) =>
  blocked.some((b) => {
    const v = b.trim().toLowerCase();
    return v !== "" && (v.startsWith("@") ? address.toLowerCase().endsWith(v) : address.toLowerCase() === v);
  });

/** Applique les expéditeurs bloqués puis les règles à un message reçu. */
export function applyRules(email: Email, settings: EmailSettings): Email {
  if (email.folder === "sent" || email.folder === "trash") return email;
  if (isBlocked(settings.blocked, email.from.email)) return { ...email, folder: "spam" };
  let next = email;
  for (const rule of settings.rules) {
    if (!ruleMatches(rule, next)) continue;
    next = {
      ...next,
      labels:
        rule.labelId && settings.labels.some((l) => l.id === rule.labelId) && !next.labels.includes(rule.labelId)
          ? [...next.labels, rule.labelId]
          : next.labels,
      read: next.read || rule.markRead,
      starred: next.starred || rule.star,
      folder: rule.archive && next.folder === "inbox" ? "archive" : next.folder,
    };
  }
  return next;
}

/** Action d'une règle, dans l'ordre d'affichage. */
type RuleAction = "label" | "markRead" | "star" | "archive";

/**
 * Résumé d'une règle, sous forme d'identifiants : l'interface en fait « Si l’objet contient « facture » → libellé
 * Factures, archiver ». `label` est le libellé appliqué, `null` s'il a été supprimé.
 */
export function describeRule(rule: Rule, labels: Label[]) {
  const actions: RuleAction[] = [];
  if (rule.labelId) actions.push("label");
  if (rule.markRead) actions.push("markRead");
  if (rule.star) actions.push("star");
  if (rule.archive) actions.push("archive");
  return {
    field: rule.field,
    value: rule.value,
    label: rule.labelId ? (labels.find((l) => l.id === rule.labelId) ?? null) : null,
    actions,
  };
}
