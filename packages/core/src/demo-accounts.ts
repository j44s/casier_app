import { COMPANIES } from "./companies";
import type { EnvironmentId } from "./environments";
import { type Role, ROLES } from "./roles";

/** Rattachement d'une personne à une entreprise, avec son rôle dans cette entreprise. */
type Membership = { company: string; role: Role };

/**
 * Comptes de démonstration (maquette, aucune vraie authentification).
 * Les identifiants sont listés dans le README. Les mots de passe respectent les règles de `password.ts`.
 *
 * Une personne peut avoir un rôle différent dans chaque entreprise (adhérent de l'une, invitée dans une autre,
 * collaborateur du cabinet…) et n'avoir accès qu'à certains environnements. Le rôle actif est celui de
 * l'entreprise sélectionnée (`activeCompanyId`, `roleIn`).
 */
export type DemoAccount = {
  id: string;
  /** Entreprises de la personne et son rôle dans chacune (au moins une ; la première sert par défaut). */
  memberships: Membership[];
  /** Environnements où la personne a un compte (au moins un). */
  environments: EnvironmentId[];
  /** Identifiant court de 6 caractères, accepté à la place de l'e-mail. */
  login: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  phone: string;
  hue: number;
};

/**
 * Même rôle dans toutes les entreprises (comptes historiques de la démonstration : un rôle, l'environnement de
 * développement seulement, donc ni choix d'environnement ni choix de rôle à la connexion).
 */
const everywhere = (role: Role): Membership[] => COMPANIES.map((c) => ({ company: c.id, role }));

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "collaborateur",
    memberships: everywhere("collaborateur"),
    environments: ["developpement"],
    login: "COLLAB",
    email: "camille.lefevre@example.com",
    password: "Collab2026",
    firstName: "Camille",
    lastName: "Lefèvre",
    jobTitle: "Collaboratrice comptable",
    phone: "+33 6 12 34 56 78",
    hue: 264,
  },
  {
    id: "adherent",
    memberships: everywhere("adherent"),
    environments: ["developpement"],
    login: "ADHERE",
    email: "julien.marchand@example.com",
    password: "Adherent2026",
    firstName: "Julien",
    lastName: "Marchand",
    jobTitle: "Gérant",
    phone: "+33 6 23 45 67 89",
    hue: 145,
  },
  {
    id: "invite",
    memberships: everywhere("invite"),
    environments: ["developpement"],
    login: "INVITE",
    email: "sophie.garnier@example.com",
    password: "Invite2026",
    firstName: "Sophie",
    lastName: "Garnier",
    jobTitle: "Expert-comptable externe",
    phone: "",
    hue: 35,
  },
  {
    // Plusieurs rôles selon l'entreprise, un seul environnement : la connexion saute l'environnement et demande le rôle.
    id: "multi",
    memberships: [
      { company: "morel", role: "adherent" },
      { company: "leroy", role: "collaborateur" },
      { company: "durand", role: "invite" },
      { company: "lumen", role: "invite" },
    ],
    environments: ["production"],
    login: "MULTIR",
    email: "lucas.bernard@example.com",
    password: "Multi2026",
    firstName: "Lucas",
    lastName: "Bernard",
    jobTitle: "Associé du cabinet Leroy",
    phone: "+33 6 34 56 78 90",
    hue: 200,
  },
  {
    // Un seul rôle (adhérent de deux entreprises), plusieurs environnements : la connexion demande l'environnement,
    // pas le rôle.
    id: "multienv",
    memberships: [
      { company: "garage", role: "adherent" },
      { company: "vasseur", role: "adherent" },
    ],
    environments: ["production", "preproduction", "recette"],
    login: "MULENV",
    email: "emma.petit@example.com",
    password: "Multienv2026",
    firstName: "Emma",
    lastName: "Petit",
    jobTitle: "Directrice administrative et financière",
    phone: "+33 6 45 67 89 01",
    hue: 320,
  },
  {
    // Plusieurs environnements ET plusieurs rôles : la connexion demande l'environnement puis le rôle.
    id: "complet",
    memberships: [
      { company: "lumen", role: "adherent" },
      { company: "leroy", role: "collaborateur" },
      { company: "garage", role: "invite" },
      { company: "vasseur", role: "invite" },
    ],
    environments: ["production", "recette", "developpement"],
    login: "MULTI2",
    email: "chloe.robert@example.com",
    password: "Complet2026",
    firstName: "Chloé",
    lastName: "Robert",
    jobTitle: "Gérante de Studio Lumen",
    phone: "+33 6 56 78 90 12",
    hue: 25,
  },
  {
    // Mainteneur : tous les droits, partout (toutes les entreprises, tous les environnements).
    id: "mainteneur",
    memberships: everywhere("mainteneur"),
    environments: ["production", "preproduction", "recette", "developpement"],
    login: "MAINTE",
    email: "maxime.leroux@example.com",
    password: "Mainteneur2026",
    firstName: "Maxime",
    lastName: "Leroux",
    jobTitle: "Mainteneur de l’application",
    phone: "+33 6 67 89 01 23",
    hue: 0,
  },
];

export const DEFAULT_ACCOUNT = DEMO_ACCOUNTS[0];

/** Retrouve le compte par e-mail ou identifiant (sans tenir compte de la casse) et vérifie le mot de passe. */
export function findAccount(identifier: string, password: string): DemoAccount | undefined {
  const account = accountByIdentifier(identifier);
  return account && account.password === password ? account : undefined;
}

/** Compte par e-mail ou identifiant court (sans tenir compte de la casse), sans vérifier le mot de passe. */
export function accountByIdentifier(identifier: string): DemoAccount | undefined {
  const id = identifier.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.email === id || a.login.toLowerCase() === id);
}

/** Rôle de la personne dans cette entreprise, ou `undefined` si elle n'en fait pas partie. */
export const roleIn = (account: DemoAccount, companyId: string | null | undefined): Role | undefined =>
  account.memberships.find((m) => m.company === companyId)?.role;

/**
 * Entreprise active : celle choisie si la personne en fait partie, sinon sa favorite, sinon sa première entreprise.
 * Une seule règle, appliquée par le navigateur et par le serveur (proxy, API).
 */
export function activeCompanyId(
  account: DemoAccount,
  picked: string | null | undefined,
  favorite?: string | null,
): string {
  if (roleIn(account, picked)) return picked!;
  if (roleIn(account, favorite)) return favorite!;
  return account.memberships[0]!.company;
}

/** Rôle actif : celui de la personne dans l'entreprise active. */
export const activeRole = (account: DemoAccount, picked: string | null | undefined, favorite?: string | null): Role =>
  roleIn(account, activeCompanyId(account, picked, favorite))!;

/** Rôles de la personne, sans doublon, dans l'ordre de `ROLES`. */
export const rolesOf = (account: DemoAccount): Role[] => {
  const roles = new Set(account.memberships.map((m) => m.role));
  return ROLES.map((r) => r.value).filter((r) => roles.has(r));
};

/** Entreprise où ouvrir la session pour ce rôle : la favorite si la personne y a ce rôle, sinon la première. */
export const companyForRole = (account: DemoAccount, role: Role, favorite?: string | null): string | undefined =>
  roleIn(account, favorite) === role ? favorite! : account.memberships.find((m) => m.role === role)?.company;
