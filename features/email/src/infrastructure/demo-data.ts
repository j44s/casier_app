/*
 * Données de démonstration (maquette) : e-mails fictifs du compte connecté (cabinet, administrations, fournisseurs,
 * banque…). Les dates sont relatives à l'heure du navigateur : la boîte n'est créée que côté client.
 * À supprimer quand la boîte viendra d'une vraie API (voir README, « Migration »).
 */
import type { Email, EmailAttachment, Person } from "../domain/email";

const P = {
  nadia: { name: "Nadia Benali", email: "nadia.benali@cabinet-casier.fr" },
  thomas: { name: "Thomas Lefèvre", email: "thomas.lefevre@cabinet-casier.fr" },
  elodie: { name: "Élodie Martin", email: "elodie.martin@cabinet-casier.fr" },
  support: { name: "Support Casier", email: "support@casier.app" },
  impots: { name: "Service des impôts des entreprises", email: "sie.lyon@impots-demo.fr" },
  social: { name: "Organisme social", email: "notifications@social-demo.fr" },
  banque: { name: "Banque Horizon", email: "alertes@banque-horizon.fr" },
  bureau: { name: "Bureau Plus", email: "facturation@bureauplus.fr" },
  energie: { name: "Énergie Rhône", email: "factures@energie-rhone.fr" },
  newsletter: { name: "Les Échos du dirigeant", email: "lettre@echos-dirigeant.fr" },
  promo: { name: "Super Promo", email: "offres@super-promo.biz" },
  julien: { name: "Julien Marchand", email: "julien.marchand@morel-associes.fr" },
} satisfies Record<string, Person>;

export const CONTACTS: Person[] = Object.values(P);

const pdf = (name: string, size: number): EmailAttachment => ({ name, size, type: "application/pdf" });

type Seed = Omit<Email, "id" | "at" | "read" | "starred" | "labels" | "attachments" | "to"> &
  Partial<Pick<Email, "read" | "starred" | "labels" | "attachments" | "to">> & { minutesAgo: number };

const SEEDS: Seed[] = [
  {
    folder: "inbox",
    from: P.nadia,
    subject: "Pièces manquantes pour la clôture de novembre",
    body: "Bonjour,\n\nPour finaliser la clôture de novembre, il nous manque encore :\n\n• le relevé bancaire du compte professionnel (fin novembre) ;\n• les factures d’achat de Bureau Plus et d’Énergie Rhône ;\n• la note de frais du déplacement à Paris.\n\nVous pouvez les déposer directement dans Fichiers, dossier « Documents à classer ».\n\nBelle journée,\nNadia Benali\nCheffe de mission",
    minutesAgo: 25,
    labels: ["cabinet"],
    starred: true,
    read: false,
  },
  {
    folder: "inbox",
    from: P.bureau,
    subject: "Votre facture n° F-2026-1184",
    body: "Bonjour,\n\nVeuillez trouver ci-joint votre facture n° F-2026-1184 d’un montant de 486,30 € TTC, payable à 30 jours.\n\nCette facture est au format Factur-X.\n\nCordialement,\nLe service facturation",
    minutesAgo: 95,
    attachments: [pdf("Facture F-2026-1184.pdf", 182_400)],
    read: false,
  },
  {
    folder: "inbox",
    from: P.banque,
    subject: "Alerte : solde inférieur au seuil de 5 000 €",
    body: "Bonjour,\n\nLe solde de votre compte professionnel se terminant par 4821 est passé sous le seuil de 5 000 € que vous avez défini.\n\nSolde au moment de l’alerte : 4 712,08 €.\n\nCe message est envoyé automatiquement, merci de ne pas y répondre.",
    minutesAgo: 60 * 5,
    read: false,
  },
  {
    folder: "inbox",
    from: P.thomas,
    subject: "Bulletins de paie de décembre : variables à transmettre",
    body: "Bonjour,\n\nPour préparer les bulletins de décembre, pouvez-vous m’envoyer avant le 18 :\n\n• les heures supplémentaires de chaque salarié ;\n• les absences (congés, maladie) ;\n• les primes de fin d’année éventuelles.\n\nUn tableau modèle est joint pour vous faciliter la tâche.\n\nMerci,\nThomas",
    minutesAgo: 60 * 26,
    labels: ["cabinet", "social"],
    attachments: [{ name: "Variables de paie - décembre.xlsx", size: 24_800, type: "application/vnd.ms-excel" }],
    read: true,
  },
  {
    folder: "inbox",
    from: P.impots,
    subject: "Avis d’échéance : acompte de CFE",
    body: "Madame, Monsieur,\n\nUn avis d’échéance relatif à la cotisation foncière des entreprises est disponible dans votre espace professionnel.\n\nDate limite de paiement : 15 décembre.\n\nCe courriel vous est adressé à titre d’information. (Message de démonstration.)",
    minutesAgo: 60 * 30,
    read: false,
    starred: true,
  },
  {
    folder: "inbox",
    from: P.energie,
    subject: "Votre facture d’électricité de novembre est disponible",
    body: "Bonjour,\n\nVotre facture de novembre d’un montant de 312,54 € TTC est disponible. Elle sera prélevée le 20 du mois.\n\nÀ bientôt,\nÉnergie Rhône",
    minutesAgo: 60 * 50,
    attachments: [pdf("Facture électricité - novembre.pdf", 96_200)],
    read: true,
  },
  {
    folder: "inbox",
    from: P.support,
    subject: "Nouveau : la messagerie instantanée arrive dans Casier",
    body: "Bonjour,\n\nÉchangez désormais en direct avec votre cabinet depuis l’espace entreprise : conversations, pièces jointes issues de Fichiers et notifications.\n\nL’équipe Casier",
    minutesAgo: 60 * 24 * 3,
    read: true,
  },
  {
    folder: "inbox",
    from: P.newsletter,
    subject: "Loi de finances : ce qui change pour les TPE en janvier",
    body: "Au sommaire cette semaine :\n\n• les nouveaux seuils de TVA ;\n• la facturation électronique, calendrier et obligations ;\n• trois questions à un expert-comptable.\n\nBonne lecture !",
    minutesAgo: 60 * 24 * 4,
    read: false,
  },
  {
    folder: "inbox",
    from: P.julien,
    subject: "Re: Rendez-vous bilan annuel",
    body: "Bonjour,\n\nLe jeudi 18 à 10 h me convient parfaitement. Je viendrai avec les inventaires de stock.\n\nÀ jeudi,\nJulien Marchand",
    minutesAgo: 60 * 24 * 6,
    labels: ["cabinet"],
    read: true,
  },
  {
    folder: "inbox",
    from: P.social,
    subject: "Attestation de vigilance disponible",
    body: "Bonjour,\n\nVotre attestation de vigilance est disponible au téléchargement. Elle est valable six mois.\n\n(Message de démonstration.)",
    minutesAgo: 60 * 24 * 9,
    attachments: [pdf("Attestation de vigilance.pdf", 64_000)],
    read: true,
  },
  {
    folder: "inbox",
    from: P.elodie,
    subject: "Votre liasse fiscale est prête à être signée",
    body: "Bonjour,\n\nLa liasse fiscale de l’exercice est prête. Vous la trouverez jointe à ce message pour relecture avant la signature électronique.\n\nN’hésitez pas à revenir vers moi pour toute question.\n\nÉlodie Martin",
    minutesAgo: 60 * 24 * 14,
    labels: ["cabinet", "fiscal"],
    attachments: [pdf("Liasse fiscale 2025.pdf", 1_240_000)],
    read: true,
  },
  {
    folder: "inbox",
    from: P.banque,
    subject: "Votre relevé de compte de novembre",
    body: "Bonjour,\n\nVotre relevé de compte professionnel de novembre est disponible dans votre espace en ligne et joint à ce message.",
    minutesAgo: 60 * 24 * 10,
    attachments: [pdf("Relevé novembre.pdf", 210_000)],
    read: true,
  },
  {
    folder: "spam",
    from: P.promo,
    subject: "🎁 Vous avez gagné un bon d’achat de 500 € !!!",
    body: "Félicitations ! Cliquez vite pour récupérer votre bon d’achat. Offre limitée.",
    minutesAgo: 60 * 8,
    read: false,
  },
  {
    folder: "sent",
    from: { name: "", email: "" },
    to: [P.nadia],
    subject: "Re: Pièces manquantes pour la clôture d’octobre",
    body: "Bonjour Nadia,\n\nC’est fait, tout est dans « Documents à classer ».\n\nBonne journée",
    minutesAgo: 60 * 24 * 33,
    read: true,
  },
  {
    folder: "sent",
    from: { name: "", email: "" },
    to: [P.julien],
    subject: "Rendez-vous bilan annuel",
    body: "Bonjour Julien,\n\nJe vous propose de faire le point sur le bilan le jeudi 18 à 10 h au cabinet. Cela vous convient-il ?\n\nBien cordialement",
    minutesAgo: 60 * 24 * 7,
    read: true,
  },
  {
    folder: "archive",
    from: P.nadia,
    subject: "Clôture d’octobre terminée",
    body: "Bonjour,\n\nLa clôture d’octobre est terminée, vous trouverez la situation intermédiaire dans Fichiers.\n\nNadia",
    minutesAgo: 60 * 24 * 32,
    labels: ["cabinet"],
    read: true,
  },
];

/** Boîte de départ : l'utilisateur connecté est destinataire des messages reçus et expéditeur des envoyés. */
export function seedEmails(me: Person, now = Date.now()): Email[] {
  return SEEDS.map(({ minutesAgo, ...s }, i) => ({
    id: `seed-${i}`,
    read: false,
    starred: false,
    labels: [],
    attachments: [],
    ...s,
    from: s.folder === "sent" ? me : s.from,
    to: s.to ?? [me],
    at: new Date(now - minutesAgo * 60_000).toISOString(),
  }));
}

/** Messages qui « arrivent » quand on actualise la boîte (un à la fois, dans l'ordre). */
export const INCOMING: Omit<Email, "id" | "at" | "to" | "folder" | "read" | "starred" | "labels">[] = [
  {
    from: P.nadia,
    subject: "Merci pour les justificatifs",
    body: "Bonjour,\n\nNous avons bien reçu vos justificatifs, merci ! La clôture de novembre sera terminée d’ici la fin de semaine.\n\nNadia",
    attachments: [],
  },
  {
    from: P.bureau,
    subject: "Votre facture n° F-2026-1210",
    body: "Bonjour,\n\nVeuillez trouver ci-joint votre facture n° F-2026-1210 d’un montant de 129,90 € TTC.\n\nLe service facturation",
    attachments: [pdf("Facture F-2026-1210.pdf", 176_000)],
  },
  {
    from: P.promo,
    subject: "Dernière chance : -70 % sur tout le site",
    body: "Ne manquez pas nos offres exceptionnelles, valables seulement aujourd’hui !",
    attachments: [],
  },
  {
    from: P.thomas,
    subject: "Bulletins de décembre disponibles",
    body: "Bonjour,\n\nLes bulletins de paie de décembre sont disponibles dans Fichiers, dossier Social.\n\nThomas",
    attachments: [],
  },
  {
    from: P.impots,
    subject: "Accusé de réception de votre déclaration de TVA",
    body: "Votre déclaration de TVA a bien été reçue. (Message de démonstration.)",
    attachments: [],
  },
];
