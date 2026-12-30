/*
 * Paramètres d'une entreprise : fiche, collecte, propriétaires et invités du coffre, et listes de référence.
 */

type Category = "commercant" | "artisan" | "autre";
type OwnerRole = "gerant" | "associe";
export type Access = "lecture" | "telechargement" | "modification";

export type CompanyInfo = {
  /** Plateforme agréée de facturation électronique. */
  approvedPlatform: boolean;
  siret: string;
  legalForm: string;
  legalName: string;
  tradeName: string;
  address: string;
  address2: string;
  postalCode: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  vatNumber: string;
  vatFranchise: boolean;
  naf: string;
  deee: boolean;
  approvedAssociation: boolean;
  vatOnDebits: boolean;
  iban: string;
  bic: string;
  capital: string;
  capitalNotApplicable: boolean;
  category: Category;
  rcs: string;
  rmNumber: string;
  rmDepartment: string;
  insurance: string;
  /** Logo (image en data URL) repris sur les devis et factures ; absent : aucun. */
  logo?: string;
};

export type Collect = {
  /** Partie avant le @ de l'adresse de collecte. */
  alias: string;
  /** Jeton de l'adresse de l'imprimante virtuelle (régénérable). */
  printerToken: string;
  autoRename: boolean;
  autoFile: boolean;
};

export type Owner = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: OwnerRole;
  active: boolean;
  /** Dossiers (entreprises) auxquels la personne a accès. */
  companies: string[];
  lastUpdateRequest: string | null;
};

export type Guest = {
  id: string;
  name: string;
  email: string;
  access: Access;
  invitedAt: string;
  expiresAt: string | null;
  accepted: boolean;
};

export type CompanySettings = { info: CompanyInfo; collect: Collect; owners: Owner[]; guests: Guest[] };

export const COLLECT_DOMAIN = "collecte.casier.app";
export const printerUrl = (token: string) => `https://imprimante.casier.app/${token}`;

/** Formes juridiques (codes affichés tels quels). */
export const LEGAL_FORMS = ["EI", "EURL", "SARL", "SAS", "SASU", "SA", "SCI", "SNC", "Association"];
/** Catégories, dans l'ordre d'affichage (libellés traduits par l'interface : `categories.<id>`). */
export const CATEGORIES = ["commercant", "artisan", "autre"] as const satisfies readonly Category[];
/** Fonctions des propriétaires, dans l'ordre d'affichage (`owners.roles.<id>`). */
export const OWNER_ROLES = ["gerant", "associe"] as const satisfies readonly OwnerRole[];
/** Niveaux d'accès des invités, du plus restreint au plus large (`guests.access.<id>`). */
export const ACCESS_LEVELS = ["lecture", "telechargement", "modification"] as const satisfies readonly Access[];
