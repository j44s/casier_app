/**
 * Bases : un dossier racine a obligatoirement une base, héritée par toute son arborescence
 * (couleur, et sous-dossiers proposés à la création).
 */
export const FOLDER_BASES = [
  "aides-et-subventions",
  "assurances",
  "banque",
  "biens-professionnels",
  "client",
  "conseil-economique-et-strategique",
  "fournisseur",
  "inventaires",
  "juridique",
  "notes-de-frais-gerant",
  "reglementations",
  "resultats-et-fiscalite",
  "social",
] as const;
export type FolderBase = (typeof FOLDER_BASES)[number];

/**
 * `plural` : nom proposé pour le dossier racine de la base. C'est un nom de dossier enregistré (donnée, repris par le
 * script de démonstration), pas un libellé : il reste en français. Libellé de la base : `folderBases.<base>` de
 * l'espace de noms « documents ».
 */
export const FOLDER_BASE_INFO: Record<FolderBase, { plural: string; hue: number }> = {
  "aides-et-subventions": { plural: "Aides et subventions", hue: 195 },
  assurances: { plural: "Assurances", hue: 230 },
  banque: { plural: "Banques", hue: 160 },
  "biens-professionnels": { plural: "Biens professionnels", hue: 20 },
  client: { plural: "Clients", hue: 300 },
  "conseil-economique-et-strategique": { plural: "Conseil économique et stratégique", hue: 85 },
  fournisseur: { plural: "Fournisseurs", hue: 55 },
  inventaires: { plural: "Inventaires", hue: 130 },
  juridique: { plural: "Juridique", hue: 265 },
  "notes-de-frais-gerant": { plural: "Notes de frais gérant", hue: 340 },
  reglementations: { plural: "Règlementations", hue: 210 },
  "resultats-et-fiscalite": { plural: "Résultats et fiscalité", hue: 15 },
  social: { plural: "Social", hue: 280 },
};

export const isFolderBase = (v: unknown): v is FolderBase => FOLDER_BASES.includes(v as FolderBase);

/** Couleurs du dossier selon sa base (variables CSS lues par FolderGlyph). Sans base : couleur par défaut. */
export function folderColors(base?: FolderBase): Record<string, string> | undefined {
  if (!base || !isFolderBase(base)) return undefined;
  const { hue } = FOLDER_BASE_INFO[base];
  return { "--folder": `oklch(0.8 0.1 ${hue})`, "--folder-tab": `oklch(0.7 0.13 ${hue})` };
}

/** Modèles de création, proposés dans les sous-dossiers : ils créent un ou plusieurs dossiers d'un coup. */
export const FOLDER_TEMPLATES = ["standard", "exercice", "mois", "tiers", "projet"] as const;
export type FolderTemplate = (typeof FOLDER_TEMPLATES)[number];

type TiersConfig = { defaultName: string; options: string[]; defaults: string[] };

/**
 * Le modèle « tiers » s'adapte à la base : un client, un fournisseur ou un compte bancaire (repli générique pour
 * les autres bases). `defaultName`, `options` et `defaults` sont des noms de dossiers créés sur le disque (données) :
 * ils restent en français. Libellés : `folderTemplates.tiers.*` (espace « documents »).
 */
export const TIERS_BY_BASE: Partial<Record<FolderBase, TiersConfig>> & { none: TiersConfig } = {
  client: {
    defaultName: "Nouveau client",
    options: ["Devis", "Factures", "Contrats", "Correspondance", "Règlements"],
    defaults: ["Devis", "Factures", "Contrats", "Correspondance"],
  },
  fournisseur: {
    defaultName: "Nouveau fournisseur",
    options: ["Commandes", "Factures", "Contrats", "Règlements", "Correspondance"],
    defaults: ["Factures", "Contrats", "Règlements"],
  },
  banque: {
    defaultName: "Nouveau compte",
    options: ["Relevés", "Prêts", "Contrats", "Correspondance"],
    defaults: ["Relevés", "Contrats"],
  },
  none: {
    defaultName: "Nouveau tiers",
    options: ["Devis", "Factures", "Contrats", "Correspondance", "Règlements"],
    defaults: ["Factures", "Contrats"],
  },
};
