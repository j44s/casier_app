import type { LegalForm } from "@casier/core/mock";

/**
 * Annuaire d'entreprises françaises (simulation d'un répertoire type INSEE/Sirene) : donnée de référence utilisée à
 * la création d'un tiers « Entreprise française » pour préremplir la fiche.
 */
export type DirectoryEntry = {
  name: string;
  siret: string;
  address: string;
  postalCode: string;
  city: string;
  vatNumber: string;
  legalForm: LegalForm | "";
};

export const TIER_DIRECTORY: readonly DirectoryEntry[] = [
  {
    name: "Centre Performance Alphasis",
    siret: "81073625700012",
    address: "Z.A. du Chêne",
    postalCode: "35760",
    city: "Saint-Grégoire",
    vatNumber: "FR20810736257",
    legalForm: "SAS",
  },
  {
    name: "Blanchard Agriculture Plancoët",
    siret: "41472433661800",
    address: "La Ville Hervé",
    postalCode: "22130",
    city: "Plancoët",
    vatNumber: "",
    legalForm: "GAEC",
  },
  {
    name: "Boras Transports",
    siret: "84895506800012",
    address: "34 rue Grenache",
    postalCode: "30210",
    city: "Fournès",
    vatNumber: "FR67848955068",
    legalForm: "SARL",
  },
  {
    name: "Delourmel Jardinage Noyal-Châtillon",
    siret: "39991677900017",
    address: "La Lande",
    postalCode: "35230",
    city: "Noyal-Châtillon-sur-Seiche",
    vatNumber: "",
    legalForm: "EIRL",
  },
  {
    name: "Earl de Penhouedo",
    siret: "39991677900017",
    address: "Penhouedo",
    postalCode: "56480",
    city: "Cléguerec",
    vatNumber: "",
    legalForm: "GAEC",
  },
  {
    name: "École Élémentaire Publique Clemenceau",
    siret: "21350223800209",
    address: "82 bd Georges Clemenceau",
    postalCode: "35200",
    city: "Rennes",
    vatNumber: "",
    legalForm: "SCI",
  },
  {
    name: "Fromagerie Lambert",
    siret: "22163620031434",
    address: "8 rue des Prés",
    postalCode: "61000",
    city: "Alençon",
    vatNumber: "FR44221636200",
    legalForm: "SARL",
  },
  {
    name: "Garage du Mail",
    siret: "50234781900023",
    address: "12 avenue du Mail",
    postalCode: "35400",
    city: "Saint-Malo",
    vatNumber: "FR33502347819",
    legalForm: "SAS",
  },
];
