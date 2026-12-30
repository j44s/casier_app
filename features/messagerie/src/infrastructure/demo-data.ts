/*
 * Données de démonstration de la messagerie (maquette) : interlocuteurs du cabinet, clients des entreprises,
 * conversations de départ (dates relatives à l'heure du navigateur) et réponses simulées du cabinet.
 */
import type { Contact, Conversation, Message } from "../domain/conversation";

/** Interlocuteurs du cabinet. */
export const CONTACTS: Contact[] = [
  { id: "nadia", name: "Nadia Benali", role: "Comptable référente", hue: 175 },
  { id: "thomas", name: "Thomas Girard", role: "Gestionnaire de paie", hue: 220 },
  { id: "elodie", name: "Élodie Martin", role: "Service facturation", hue: 350 },
  { id: "support", name: "Support Casier", role: "Assistance", hue: 264 },
];

/** Interlocuteur côté entreprise (auteur « me » vu du cabinet), par entreprise. */
export const CLIENTS: Record<string, string> = {
  morel: "Julien Marchand",
  durand: "Claire Durand",
  leroy: "Antoine Leroy",
  garage: "Karim Haddad",
  lumen: "Inès Fabre",
  vasseur: "Paul Vasseur",
};

/** Réponse simulée du cabinet après un envoi. */
export function autoReply(contactId: string, attachments: number): string {
  if (attachments > 0) {
    return `Merci, j’ai bien reçu ${attachments > 1 ? `les ${attachments} fichiers` : "le fichier"}. Je m’en occupe et reviens vers vous si besoin.`;
  }
  const replies: Record<string, string> = {
    nadia: "Bien noté, merci ! Je regarde ça dans la journée.",
    thomas: "Entendu, je mets à jour le dossier de paie et je vous confirme.",
    elodie: "Merci pour votre retour, je vérifie la facture et je reviens vers vous.",
    support: "Merci pour votre message. Un conseiller vous répond au plus vite.",
  };
  return replies[contactId] ?? "Merci, c’est noté.";
}

const ago = (now: number, minutes: number) => new Date(now - minutes * 60_000).toISOString();

export function seedConversations(now = Date.now()): Conversation[] {
  const msg = (id: string, author: string, minutes: number, text: string, read = true): Message => ({
    id,
    author,
    text,
    at: ago(now, minutes),
    attachments: [],
    ...(author === "me" ? { read } : {}),
  });
  const conversation = (
    c: Omit<Conversation, "lastReadAt" | "cabinetReadAt">,
    lastReadMinutes: number,
    cabinetReadMinutes: number,
  ): Conversation => ({ ...c, lastReadAt: ago(now, lastReadMinutes), cabinetReadAt: ago(now, cabinetReadMinutes) });

  return [
    /* ---------- Atelier Morel ---------- */
    conversation(
      {
        id: "c-cloture",
        subject: "Pièces manquantes · clôture de novembre",
        contactId: "nadia",
        companyId: "morel",
        messages: [
          msg("m1", "nadia", 60 * 27, "Bonjour, je prépare la clôture de novembre pour l’Atelier Morel."),
          msg("m2", "me", 60 * 26.5, "Bonjour Nadia, très bien. Il vous manque quelque chose ?"),
          msg(
            "m3",
            "nadia",
            42,
            "Oui : le relevé bancaire de novembre et les deux factures Leroy Merlin du 14/11. Vous pouvez les joindre directement ici depuis Fichiers.",
          ),
          msg("m4", "nadia", 40, "Merci d’avance 🙏"),
        ],
      },
      60 * 26,
      40,
    ),
    conversation(
      {
        id: "c-facturx",
        subject: "Facture fournisseur au format Factur-X",
        contactId: "elodie",
        companyId: "morel",
        messages: [
          msg(
            "m1",
            "elodie",
            60 * 3,
            "Bonjour, la facture de Transports Vasseur a été reçue au format Factur-X : elle a été intégrée automatiquement. Pouvez-vous l’approuver depuis l’accueil ?",
          ),
        ],
      },
      60 * 5,
      60 * 3,
    ),
    conversation(
      {
        id: "c-paie",
        subject: "Bulletins de paie de décembre",
        contactId: "thomas",
        companyId: "morel",
        messages: [
          msg(
            "m1",
            "thomas",
            60 * 24 * 3,
            "Bonjour, avez-vous des variables de paie pour décembre (primes, absences) ?",
          ),
          msg("m2", "me", 60 * 24 * 2.5, "Oui, une prime de fin d’année de 300 € pour chaque salarié."),
          msg("m3", "thomas", 60 * 24 * 2, "Parfait, c’est noté. Les bulletins seront disponibles le 28."),
          msg("m4", "me", 60 * 24 * 2 - 5, "Merci Thomas !"),
        ],
      },
      60 * 24 * 2,
      60 * 24 * 2 - 10,
    ),

    /* ---------- Boulangerie Durand ---------- */
    conversation(
      {
        id: "c-durand-tva",
        subject: "TVA sur la vente à emporter",
        contactId: "nadia",
        companyId: "durand",
        messages: [
          msg(
            "m1",
            "me",
            25,
            "Bonjour, nous lançons des sandwichs à emporter en janvier. Quel taux de TVA devons-nous appliquer ?",
            false,
          ),
          msg("m2", "me", 24, "Et faut-il le séparer des ventes de pain sur la caisse ?", false),
        ],
      },
      25,
      60 * 24,
    ),

    /* ---------- Cabinet Leroy & Associés ---------- */
    conversation(
      {
        id: "c-leroy-bilan",
        subject: "Projet de bilan 2026",
        contactId: "nadia",
        companyId: "leroy",
        messages: [
          msg(
            "m1",
            "nadia",
            60 * 6,
            "Bonjour, le projet de bilan est disponible dans vos fichiers, dossier « Comptabilité ».",
          ),
          msg(
            "m2",
            "me",
            60 * 2,
            "Merci. Le poste « charges à payer » me paraît élevé : pouvez-vous m’en donner le détail ?",
            false,
          ),
        ],
      },
      60 * 2,
      60 * 5,
    ),

    /* ---------- Garage du Centre ---------- */
    conversation(
      {
        id: "c-garage-apprenti",
        subject: "Embauche d’un apprenti",
        contactId: "thomas",
        companyId: "garage",
        messages: [
          msg(
            "m1",
            "me",
            60 * 20,
            "Bonjour Thomas, nous embauchons un apprenti mécanicien à partir du 5 janvier.",
            false,
          ),
          msg("m2", "me", 60 * 19.5, "Je vous transmets son contrat dès qu’il est signé.", false),
        ],
      },
      60 * 20,
      60 * 24 * 3,
    ),

    /* ---------- Studio Lumen ---------- */
    conversation(
      {
        id: "c-lumen-relance",
        subject: "Relance d’une facture client",
        contactId: "elodie",
        companyId: "lumen",
        messages: [
          msg(
            "m1",
            "me",
            60 * 24 * 4,
            "Bonjour, un client ne nous a pas réglé sa facture d’octobre. Pouvez-vous le relancer ?",
          ),
          msg("m2", "elodie", 60 * 24 * 3, "C’est fait : une relance est partie ce matin, je vous tiens au courant."),
          msg("m3", "me", 60 * 24 * 3 - 30, "Merci beaucoup !"),
        ],
      },
      60 * 24 * 3,
      60 * 24 * 3 - 40,
    ),

    /* ---------- Transports Vasseur ---------- */
    conversation(
      {
        id: "c-vasseur-ndf",
        subject: "Notes de frais des chauffeurs",
        contactId: "nadia",
        companyId: "vasseur",
        messages: [
          msg("m1", "me", 60 * 30, "Bonjour, comment transmettre les notes de frais de nos chauffeurs chaque mois ?"),
          msg(
            "m2",
            "nadia",
            60 * 28,
            "Bonjour, le plus simple est de les déposer dans « Documents à classer » : nous les traitons chaque semaine.",
          ),
        ],
      },
      60 * 29,
      60 * 28,
    ),

    /* ---------- message de bienvenue, pour chaque entreprise ---------- */
    ...Object.keys(CLIENTS).map((companyId) =>
      conversation(
        {
          id: `c-bienvenue-${companyId}`,
          subject: "Bienvenue dans la messagerie",
          contactId: "support",
          companyId,
          messages: [
            msg(
              "m1",
              "support",
              60 * 24 * 10,
              "Bienvenue ! Échangez ici avec votre cabinet en toute sécurité : posez vos questions et joignez vos documents sans passer par l’e-mail.",
            ),
          ],
        },
        60 * 24 * 9,
        60 * 24 * 10,
      ),
    ),
  ];
}
