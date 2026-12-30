/* Notifications de démonstration (maquette) : générées dans le navigateur, pas encore reliées aux vraies données. */
import { COMPANIES } from "@casier/core/companies";

import type { AppNotification, Domain, EventType } from "../domain/notification";

const PEOPLE = ["Julien Marchand", "Sophie Bernard", "Lucas Petit", "Emma Roux", "Hugo Fontaine"];
const FOLDERS = ["Factures fournisseurs", "Relevés bancaires", "Notes de frais", "Contrats", "Bulletins de paie"];
const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];
const DEVICES = ["Chrome, macOS", "Safari, iPhone", "Edge, Windows", "Firefox, Ubuntu"];

/** Ordre des types : une majorité de dépôts, comme dans la réalité. */
const TYPE_CYCLE: EventType[] = [
  "depot",
  "depot",
  "partage",
  "depot",
  "echeance",
  "import",
  "depot",
  "paie",
  "signature",
  "depot",
  "stockage",
  "depot",
  "securite",
  "import",
  "depot",
  "echeance",
  "message",
  "actualite",
  "message-client",
];

function describe(type: EventType, i: number, company: string): { text: string; domain: Domain } {
  const person = PEOPLE[i % PEOPLE.length];
  const folder = FOLDERS[(i * 3) % FOLDERS.length];
  switch (type) {
    case "depot":
      return i % 3 === 0
        ? {
            text: `${person} a déposé « Contrat-prestation-${2026 - (i % 2)}.pdf » dans le dossier Contrats.`,
            domain: "juridique",
          }
        : {
            text: `Une facture de ${(((i * 137.31) % 2400) + 18).toFixed(2).replace(".", ",")} € vient d’être ajoutée au coffre ${company} dans le dossier ${folder}.`,
            domain: "comptabilite",
          };
    case "partage":
      return { text: `${person} vous a donné accès au dossier « ${folder} » de ${company}.`, domain: "general" };
    case "import":
      return { text: `${(i % 14) + 2} fichiers ont été importés dans « Documents à classer ».`, domain: "general" };
    case "signature":
      return {
        text: `La lettre de mission ${2027 - (i % 2)} de ${company} attend votre signature.`,
        domain: "juridique",
      };
    case "echeance":
      return i % 2
        ? { text: `Échéance de TVA dans 5 jours pour ${company} : pensez à transmettre vos pièces.`, domain: "fiscal" }
        : { text: `L’avis de CFE de ${company} est disponible ; règlement attendu avant le 15.`, domain: "fiscal" };
    case "paie":
      return {
        text: `Les bulletins de paie de ${MONTHS[(i * 5) % 12]} sont disponibles pour ${company}.`,
        domain: "social",
      };
    case "stockage":
      return { text: `${company} utilise ${80 + (i % 4) * 5} % de son espace de stockage.`, domain: "general" };
    case "securite":
      return {
        text: `Nouvelle connexion à votre compte depuis un nouvel appareil (${DEVICES[i % DEVICES.length]}).`,
        domain: "general",
      };
    case "message":
      return { text: `Votre cabinet vous a écrit au sujet de ${company} dans la messagerie.`, domain: "general" };
    case "message-client":
      return { text: `${company} a envoyé un nouveau message au cabinet.`, domain: "general" };
    case "actualite":
      return { text: `Nouvelle actualité du cabinet : « Loi de finances 2027, ce qui change ».`, domain: "fiscal" };
    case "paiement":
      return i % 2
        ? {
            text: `La facture FD-54872 d’Imprimerie Duval (375,48 €) a été payée par virement.`,
            domain: "comptabilite",
          }
        : { text: `Un paiement de 245,28 € a été déclaré sur la facture d’Énergie Verte.`, domain: "comptabilite" };
    case "banque":
      return {
        text: `La connexion à Revolut Business a expiré : reconnectez la banque pour reprendre la synchronisation.`,
        domain: "comptabilite",
      };
    case "justificatif":
      return {
        text: `${(i % 9) + 3} nouvelles transactions de ${company} attendent leur pièce justificative.`,
        domain: "comptabilite",
      };
  }
}

/**
 * Notifications bancaires, ajoutées après les autres pour ne pas changer les identifiants déjà enregistrés
 * (lu / non lu, suppressions) : type, entreprise et ancienneté en minutes.
 */
const BANK_NOTIFICATIONS: { type: EventType; companyId: string; minutes: number; unread: boolean }[] = [
  { type: "banque", companyId: "morel", minutes: 95, unread: true },
  { type: "paiement", companyId: "morel", minutes: 26 * 60, unread: true },
  { type: "justificatif", companyId: "morel", minutes: 2 * 24 * 60, unread: false },
  { type: "paiement", companyId: "morel", minutes: 9 * 24 * 60, unread: false },
  { type: "justificatif", companyId: "morel", minutes: 32 * 24 * 60, unread: false },
];

/** Notifications de démonstration, de la plus récente à la plus ancienne, datées par rapport à `now`. */
export function generateNotifications(now = Date.now()): AppNotification[] {
  const anchor = Math.floor(now / 60_000) * 60_000;
  return Array.from({ length: 64 }, (_, i) => {
    const type = TYPE_CYCLE[i % TYPE_CYCLE.length];
    const company = type === "securite" ? null : COMPANIES[(i * 7 + (i >> 2)) % COMPANIES.length];
    const minutes = 4 + i * i * 24 + i * 35; // de quelques minutes à ~2 mois
    return {
      id: `notif-${i + 1}`,
      type,
      companyId: company?.id ?? null,
      ...describe(type, i, company?.name ?? ""),
      date: new Date(anchor - minutes * 60_000).toISOString(),
      unread: i < 6 || (i < 24 && i % 5 === 2),
    };
  })
    .concat(
      BANK_NOTIFICATIONS.map((b, j) => ({
        id: `notif-banque-${j + 1}`,
        type: b.type,
        companyId: b.companyId,
        ...describe(b.type, j, COMPANIES.find((c) => c.id === b.companyId)?.name ?? ""),
        date: new Date(anchor - b.minutes * 60_000).toISOString(),
        unread: b.unread,
      })),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}
