/** Générateurs de données fictives (graine fixe : mêmes données au serveur et au navigateur). */
/**
 * Données fictives de l'écran « Administration » (maquette).
 * Générées avec une graine fixe : identiques côté serveur et navigateur, sans écart d'hydratation.
 */

export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export const FIRST = [
  "Camille",
  "Lucas",
  "Léa",
  "Hugo",
  "Chloé",
  "Louis",
  "Manon",
  "Jules",
  "Inès",
  "Arthur",
  "Sarah",
  "Nathan",
  "Emma",
  "Théo",
  "Zoé",
  "Paul",
  "Jade",
  "Gabriel",
  "Lina",
  "Raphaël",
  "Alice",
  "Maël",
  "Anaïs",
  "Tom",
];
export const LAST = [
  "Martin",
  "Bernard",
  "Petit",
  "Robert",
  "Richard",
  "Durand",
  "Dubois",
  "Moreau",
  "Laurent",
  "Simon",
  "Michel",
  "Lefèvre",
  "Leroy",
  "Roux",
  "David",
  "Bertrand",
  "Morel",
  "Fournier",
  "Girard",
  "Bonnet",
  "Dupont",
  "Lambert",
  "Fontaine",
  "Rousseau",
  "Vincent",
  "Muller",
  "Faure",
  "André",
  "Mercier",
  "Blanc",
];
export const TRADES = [
  "Boulangerie",
  "Garage",
  "Cabinet",
  "Atelier",
  "Transports",
  "Menuiserie",
  "Pharmacie",
  "Studio",
  "Ferme",
  "Restaurant",
  "Plomberie",
  "Librairie",
  "Fromagerie",
  "Imprimerie",
  "Domaine",
];
export const DOMAINS = ["exemple.fr", "mail-demo.fr", "courrier.test", "demo-entreprise.fr"];

export const LEGAL_FORMS = ["EI", "EIRL", "EURL", "SARL", "SAS", "SASU", "SA", "SCEA", "GAEC", "SCI"] as const;
export type LegalForm = (typeof LEGAL_FORMS)[number];

export const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
export const digits = (r: () => number, n: number) => Array.from({ length: n }, () => Math.floor(r() * 10)).join("");
export const pick = <T>(r: () => number, list: readonly T[]) => list[Math.floor(r() * list.length)];
/** Entier 32 bits stable tiré d'un texte (graine des données d'une entreprise) : ne pas changer, les démos en dépendent. */
export const hashString = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
