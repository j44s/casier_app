import { isMaintainer, isStaff, type Role } from "./roles";

/**
 * Services (fonctionnalités) de l'application et permissions, sur le modèle de Laravel :
 *
 * - une permission s'écrit `service.action` (« documents.read », « messagerie.create »…) ;
 * - `service.*` donne toutes les actions d'un service, `*` donne tous les droits ;
 * - actions : `read` (lecture), `create` (création), `update` (modification), `delete` (suppression),
 *   chaque service ne proposant que celles qui ont un sens pour lui ;
 * - avoir accès à un service, c'est avoir son action principale (la lecture, ou la seule action proposée) :
 *   sans elle, le service n'est pas affiché (navigation, boutons, blocs de l'accueil, notifications…).
 *
 * Le rôle donne les permissions par défaut (`defaultPermissions`). Un collaborateur peut ensuite, dans
 * Administration › Utilisateurs, accorder ou retirer chaque permission à une personne. Deux plafonds s'appliquent
 * quelles que soient les permissions accordées :
 * - les services `staffOnly` restent réservés aux collaborateurs du cabinet ;
 * - les services avec `roles` restent réservés à ces rôles (ex. comptes bancaires : adhérent seulement) ;
 *   le mainteneur (`isMaintainer`) passe outre ces deux plafonds : il a tous les droits ;
 * - un rôle limité (`ROLE_SCOPES`, ex. invité) n'a droit qu'aux services et actions de son périmètre.
 */

const ACTIONS = ["read", "create", "update", "delete"] as const;
export type Action = (typeof ACTIONS)[number];

/** Droits passés à un module réutilisable par l’écran qui l’affiche (ex. `can(service, "create")`). */
export type Rights = Partial<Record<Action, boolean>>;

export const SERVICE_GROUPS = [
  { id: "entreprise", label: "Espace entreprise" },
  { id: "utilisateur", label: "Espace utilisateur" },
  { id: "cabinet", label: "Outils du cabinet" },
] as const;
type ServiceGroup = (typeof SERVICE_GROUPS)[number]["id"];

export const SERVICE_IDS = [
  "documents",
  "depot",
  "recherche",
  "messagerie",
  "actualites",
  "tableau-de-bord",
  "demarches",
  "parametres-entreprise",
  "banque",
  "ventes",
  "devis",
  "factures",
  "articles",
  "achats",
  "journal-caisse",
  "journal-caisse-saisie",
  "journal-caisse-parametres",
  "livrables",
  "email",
  "trousseau",
  "assistance",
  "messagerie-cabinet",
  "gestion-actualites",
  "administration",
  "suivi-ouvertures",
] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

/** `*`, `service.*` ou `service.action`. */
export type Permission = "*" | `${ServiceId}.*` | `${ServiceId}.${Action}`;

export type Service = {
  id: ServiceId;
  label: string;
  description: string;
  group: ServiceGroup;
  /** Actions proposées, avec ce qu'elles permettent dans ce service. */
  actions: Partial<Record<Action, string>>;
  /** Réservé aux collaborateurs du cabinet, quelles que soient les permissions accordées. */
  staffOnly?: boolean;
  /** Actions réservées aux collaborateurs du cabinet (les autres rôles conservent les actions restantes). */
  staffActions?: readonly Action[];
  /** Réservé à ces rôles, quelles que soient les permissions accordées (même `*` d'un collaborateur). */
  roles?: readonly Role[];
};

export const SERVICES: Service[] = [
  {
    id: "documents",
    label: "Fichiers",
    description: "Explorateur de fichiers, aperçu et corbeille.",
    group: "entreprise",
    actions: {
      read: "Parcourir et ouvrir les fichiers",
      create: "Créer des dossiers, importer des fichiers",
      update: "Renommer, déplacer",
      delete: "Mettre à la corbeille",
    },
  },
  {
    id: "depot",
    label: "Dépôt de fichiers",
    description: "Bouton « Déposer » de la barre d’application.",
    group: "entreprise",
    actions: { create: "Déposer des fichiers" },
  },
  {
    id: "recherche",
    label: "Recherche",
    description: "Bouton « Rechercher » et raccourci ⌘K.",
    group: "entreprise",
    actions: { read: "Rechercher dans les fichiers" },
  },
  {
    id: "messagerie",
    label: "Messagerie",
    description: "Conversations avec le cabinet.",
    group: "entreprise",
    actions: { read: "Lire les conversations", create: "Écrire et démarrer des conversations" },
  },
  {
    id: "actualites",
    label: "Actualités",
    description: "Actualités du cabinet sur l’accueil et leur page.",
    group: "entreprise",
    actions: { read: "Lire les actualités" },
  },
  {
    id: "tableau-de-bord",
    label: "Tableau de bord",
    description: "Indicateurs et graphiques de l’entreprise (autres services).",
    group: "entreprise",
    actions: { read: "Consulter le tableau de bord" },
  },
  {
    id: "demarches",
    label: "Démarches en ligne",
    description: "Accès aux portails administratifs : ameli, URSSAF, impots.gouv… (autres services).",
    group: "entreprise",
    actions: { read: "Consulter les démarches" },
  },
  {
    id: "parametres-entreprise",
    label: "Paramètres de l’entreprise",
    description: "Fiche de l’entreprise, collecte des documents, propriétaires et invités du coffre.",
    group: "entreprise",
    actions: {
      read: "Consulter les paramètres",
      create: "Ajouter des propriétaires, inviter",
      update: "Modifier la fiche, la collecte et les accès",
      delete: "Retirer des propriétaires et des invités",
    },
  },
  {
    id: "banque",
    label: "Comptes bancaires",
    description: "Comptes et transactions de l’entreprise, connexions bancaires, paiement des factures.",
    group: "entreprise",
    // Comptes et paiements de l'entreprise : seul son représentant (adhérent) y accède, pas le cabinet ni un invité.
    roles: ["adherent"],
    actions: {
      read: "Consulter les comptes et les transactions",
      create: "Connecter une banque",
      update: "Payer, déclarer un paiement, rapprocher, gérer les IBAN et les réglages",
      delete: "Retirer une banque",
    },
  },
  {
    id: "ventes",
    label: "Ventes",
    description: "Écran Ventes et clients (devis et factures ont chacun leur service).",
    group: "entreprise",
    actions: {
      read: "Ouvrir l’écran Ventes, consulter les clients",
      create: "Créer des clients",
      update: "Modifier les clients",
      delete: "Supprimer des clients",
    },
  },
  {
    id: "devis",
    label: "Devis",
    description: "Onglet « Devis » de l’écran Ventes.",
    group: "entreprise",
    actions: {
      read: "Consulter les devis",
      create: "Créer des devis",
      update: "Modifier, envoyer, changer l’état d’un devis",
      delete: "Supprimer un devis brouillon",
    },
  },
  {
    id: "factures",
    label: "Factures",
    description: "Onglet « Factures » de l’écran Ventes (factures et avoirs) et factures à approuver de l’accueil.",
    group: "entreprise",
    actions: {
      read: "Consulter les factures et les avoirs",
      create: "Créer des factures et des avoirs",
      update: "Modifier, envoyer, encaisser, approuver ou refuser une facture",
      delete: "Supprimer une facture brouillon",
    },
  },
  {
    id: "articles",
    label: "Articles",
    description: "Écran Articles (base article).",
    group: "entreprise",
    actions: {
      read: "Ouvrir l’écran Articles, consulter les articles",
      create: "Créer des articles",
      update: "Modifier les articles",
      delete: "Supprimer des articles",
    },
  },
  {
    id: "achats",
    label: "Achats",
    description: "Écran Achats : factures fournisseurs et fournisseurs (montant à payer sur le widget de l’accueil).",
    group: "entreprise",
    actions: {
      read: "Ouvrir l’écran Achats, consulter les fournisseurs et les factures",
      create: "Créer des fournisseurs",
      update: "Modifier les fournisseurs",
      delete: "Supprimer des fournisseurs",
    },
  },
  {
    id: "journal-caisse",
    label: "Journal de caisse",
    description: "Écran Journal de caisse (Z de caisse) : activation du module et calendrier mensuel.",
    group: "entreprise",
    actions: {
      read: "Ouvrir le journal de caisse et consulter le calendrier",
      update: "Marquer une journée comme fermeture ou repos",
    },
  },
  {
    id: "journal-caisse-saisie",
    label: "Saisie de caisse",
    description: "Saisie journalière des Z de caisse (ventes, encaissements, espèces et clôture).",
    group: "entreprise",
    actions: {
      read: "Consulter la saisie d’une journée de caisse",
      create: "Ouvrir et saisir une nouvelle journée de caisse",
      update: "Modifier une saisie, marquer une fermeture et clôturer la caisse",
    },
  },
  {
    id: "journal-caisse-parametres",
    label: "Paramètres du journal de caisse",
    description: "Gestion des caisses enregistreuses, catégories de produits et moyens de paiement.",
    group: "entreprise",
    staffActions: ["create", "update", "delete"],
    actions: {
      read: "Consulter les paramètres du journal de caisse",
      create: "Ajouter des caisses, catégories et moyens de paiement",
      update: "Modifier les caisses, catégories et moyens de paiement",
      delete: "Supprimer des caisses, catégories ou moyens de paiement",
    },
  },
  {
    id: "livrables",
    label: "Livrables",
    description: "Documents produits par le cabinet, à valider par l’entreprise (widget de l’accueil).",
    group: "entreprise",
    actions: { read: "Consulter les livrables", update: "Valider un livrable" },
  },
  {
    id: "email",
    label: "E-mails",
    description: "Boîte e-mail, règles de tri et réglages.",
    group: "utilisateur",
    actions: {
      read: "Lire les e-mails",
      create: "Écrire, répondre, transférer",
      update: "Classer (libellés, archives, suivis) et modifier les réglages",
      delete: "Supprimer",
    },
  },
  {
    id: "trousseau",
    label: "Trousseau",
    description: "Mots de passe protégés par un code.",
    group: "utilisateur",
    actions: {
      read: "Consulter les mots de passe",
      create: "Ajouter",
      update: "Modifier",
      delete: "Supprimer",
    },
  },
  {
    id: "assistance",
    label: "Assistance",
    description: "Réglages et demandes d’assistance.",
    group: "utilisateur",
    actions: { read: "Consulter", update: "Modifier les réglages" },
  },
  {
    id: "messagerie-cabinet",
    label: "Messagerie de toutes les entreprises",
    description: "Conversations de toutes les entreprises, vues du cabinet.",
    group: "cabinet",
    staffOnly: true,
    actions: { read: "Lire les conversations", create: "Répondre aux entreprises" },
  },
  {
    id: "gestion-actualites",
    label: "Gestion des actualités",
    description: "Rédiger et publier les actualités du cabinet.",
    group: "cabinet",
    staffOnly: true,
    actions: { read: "Consulter", create: "Rédiger", update: "Modifier, publier", delete: "Supprimer" },
  },
  {
    id: "administration",
    label: "Administration",
    description: "Entreprises, utilisateurs, contacts et droits d’accès.",
    group: "cabinet",
    staffOnly: true,
    actions: { read: "Consulter", create: "Ajouter", update: "Modifier, gérer les droits", delete: "Supprimer" },
  },
  {
    id: "suivi-ouvertures",
    label: "Suivi des ouvertures",
    description: "Dossiers, collectes d’adhésion et invitations.",
    group: "cabinet",
    staffOnly: true,
    actions: { read: "Consulter", create: "Inviter", update: "Valider, relancer", delete: "Supprimer" },
  },
];

export const serviceById = (id: ServiceId) => SERVICES.find((s) => s.id === id)!;

/**
 * Périmètre maximal d'un rôle limité : seuls ces services et ces actions peuvent lui être accordés (sans entrée,
 * le rôle n'est pas limité). Invité : consulter et rechercher les fichiers, rien d'autre (ni dépôt, ni import,
 * ni renommage, déplacement ou suppression).
 */
const ROLE_SCOPES: Partial<Record<Role, Partial<Record<ServiceId, readonly Action[]>>>> = {
  invite: { documents: ["read"], recherche: ["read"] },
};

/** Actions proposées par un service, dans l'ordre lecture → suppression. */
const actionsOf = (id: ServiceId): Action[] => ACTIONS.filter((a) => a in serviceById(id).actions);

/** Action qui donne accès au service : la lecture, ou sa seule action. */
export const primaryAction = (id: ServiceId): Action => {
  const actions = actionsOf(id);
  return actions.includes("read") ? "read" : actions[0]!;
};

/** Rôle au périmètre limité : ses permissions s'écrivent action par action (jamais `*` ni `service.*`). */
export const isScoped = (role: Role | null) => Boolean(role && ROLE_SCOPES[role]);

/** Actions d'un service qui peuvent être accordées à ce rôle (toutes, sauf périmètre limité ou réservées au cabinet). */
export const actionsFor = (id: ServiceId, role: Role | null): Action[] => {
  const s = serviceById(id);
  const scope = role ? ROLE_SCOPES[role] : undefined;
  const allowed = scope ? actionsOf(id).filter((a) => scope[id]?.includes(a)) : actionsOf(id);
  return role && !isStaff(role) && s.staffActions ? allowed.filter((a) => !s.staffActions!.includes(a)) : allowed;
};

/** Peut-on accorder ce service à une personne de ce rôle ? */
export const isGrantable = (service: ServiceId, role: Role | null) => {
  const s = serviceById(service);
  return (
    Boolean(role) &&
    (!s.staffOnly || isStaff(role!)) &&
    (!s.roles || s.roles.includes(role!) || isMaintainer(role!)) &&
    actionsFor(service, role).length > 0
  );
};

/** Service réservé à certains rôles (outils du cabinet, comptes bancaires de l'adhérent), plutôt que commun à tous. */
export const isRoleSpecific = (service: ServiceId) => {
  const s = serviceById(service);
  return Boolean(s.staffOnly || s.roles);
};

/** Permissions par défaut d'un rôle : `*` pour un collaborateur, sinon tous les services qu'il peut recevoir. */
export const defaultPermissions = (role: Role | null): Permission[] =>
  !role
    ? []
    : isStaff(role)
      ? ["*"]
      : isScoped(role)
        ? SERVICE_IDS.flatMap((id) => actionsFor(id, role).map((a) => `${id}.${a}` as const))
        : SERVICE_IDS.filter((id) => isGrantable(id, role)).map((id) => `${id}.*` as const);

/** La liste de permissions autorise-t-elle cette action ? (`*`, `service.*` ou `service.action`) */
const permits = (permissions: readonly Permission[], service: ServiceId, action: Action) =>
  permissions.includes("*") || permissions.includes(`${service}.*`) || permissions.includes(`${service}.${action}`);

/**
 * Droit effectif : permissions personnalisées (`granted`) ou, à défaut, celles du rôle ;
 * toujours limité à ce que le rôle peut recevoir et aux actions que le service propose.
 * Sans `action`, c'est l'accès au service (son action principale).
 */
export function hasPermission(
  role: Role | null,
  granted: readonly Permission[] | null | undefined,
  service: ServiceId,
  action: Action = primaryAction(service),
): boolean {
  if (!isGrantable(service, role) || !actionsFor(service, role).includes(action)) return false;
  return permits(granted ?? defaultPermissions(role), service, action);
}

/* ---------- conversion pour l'édition : actions par service ↔ liste de permissions ---------- */

export type ActionMap = Partial<Record<ServiceId, Action[]>>;

/** Actions effectivement accordées, service par service. */
export function expandPermissions(permissions: readonly Permission[], role: Role | null): ActionMap {
  const map: ActionMap = {};
  for (const id of SERVICE_IDS) {
    if (!isGrantable(id, role)) continue;
    const actions = actionsFor(id, role).filter((a) => permits(permissions, id, a));
    if (actions.length) map[id] = actions;
  }
  return map;
}

/**
 * Liste de permissions la plus courte : `*` si tout est accordé, `service.*` pour un service complet.
 * Rôle limité : action par action, pour ne jamais laisser croire à des droits complets.
 */
export function compactPermissions(map: ActionMap, role: Role | null): Permission[] {
  const grantable = SERVICE_IDS.filter((id) => isGrantable(id, role));
  const full = (id: ServiceId) => actionsFor(id, role).every((a) => map[id]?.includes(a));
  const scoped = isScoped(role);
  if (!scoped && grantable.length && grantable.every(full)) return ["*"];
  return grantable.flatMap((id): Permission[] => {
    if (!scoped && full(id)) return [`${id}.*`];
    return actionsFor(id, role)
      .filter((a) => map[id]?.includes(a))
      .map((a) => `${id}.${a}` as const);
  });
}

/** Normalise une ancienne valeur enregistrée (« documents » → « documents.* ») et ignore l'inconnu. */
export function parsePermission(value: string): Permission | null {
  if (value === "*") return "*";
  const [service, action] = value.split(".") as [string, string | undefined];
  if (!SERVICE_IDS.includes(service as ServiceId)) return null;
  if (action === undefined || action === "*") return `${service as ServiceId}.*`;
  return ACTIONS.includes(action as Action) ? `${service as ServiceId}.${action as Action}` : null;
}
