import { COMPANIES, companyById } from "@casier/core/companies";
import { toHex } from "@casier/core/bytes";
import { hashString, slug as slugOf } from "@casier/core/mock";

import { type CompanySettings, LEGAL_FORMS } from "../domain/company";
import { vatFromSiret } from "../domain/validation";

/* Maquette : valeurs de départ fictives, stables pour chaque entreprise (tirées de son identifiant). */

/** Jeton aléatoire de l'adresse d'imprimante virtuelle. */
export const printerToken = () =>
  toHex(crypto.getRandomValues(new Uint8Array(12))).replace(/(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");

/** Clé de Luhn (SIRET, SIREN). */
const luhn = (digits: string) =>
  [...digits].reverse().reduce((sum, c, i) => {
    let v = Number(c);
    if (i % 2) v = v * 2 > 9 ? v * 2 - 9 : v * 2;
    return sum + v;
  }, 0) %
    10 ===
  0;

/** SIRET valide (clé de Luhn) tiré d'un nombre. */
function siretFrom(n: number) {
  const base = String(310000000 + (n % 600000000)).slice(0, 9) + "0001";
  for (let d = 0; d < 10; d++) if (luhn(base + d)) return base + d;
  return base + "0";
}

const STREETS = [
  "12, rue de la République",
  "4, avenue Jean Jaurès",
  "78, chemin des Berniers",
  "23, quai Victor Hugo",
];
const POSTAL: Record<string, string> = {
  Lyon: "69002",
  Nantes: "44000",
  Paris: "75008",
  Lille: "59000",
  Bordeaux: "33000",
  Rouen: "76000",
};

/** Paramètres de départ d'une entreprise : fictifs, stables pour chaque entreprise (sauf le jeton d'imprimante). */
export function seedSettings(companyId: string): CompanySettings {
  const company = companyById(companyId) ?? COMPANIES[0]!;
  const h = hashString(company.id);
  const siret = siretFrom(h);
  const slug = slugOf(company.name);
  return {
    info: {
      approvedPlatform: h % 3 === 0,
      siret,
      legalForm: LEGAL_FORMS[h % 6]!,
      legalName: company.name,
      tradeName: company.name,
      address: STREETS[h % STREETS.length]!,
      address2: "",
      postalCode: POSTAL[company.city] ?? "75000",
      city: company.city,
      country: "France",
      email: `contact@${slug}.fr`,
      phone: `01 ${String(10 + (h % 89))} ${String(10 + ((h >> 3) % 89))} ${String(10 + ((h >> 5) % 89))} ${String(10 + ((h >> 7) % 89))}`,
      vatNumber: vatFromSiret(siret),
      vatFranchise: false,
      naf: ["47.11B", "10.71C", "69.10Z", "45.20A", "74.20Z", "49.41A"][h % 6]!,
      deee: false,
      approvedAssociation: h % 2 === 0,
      vatOnDebits: false,
      iban: "",
      bic: "BDFEFRPPCCT",
      capital: String(1000 * (1 + (h % 50))),
      capitalNotApplicable: false,
      category: (["commercant", "artisan", "autre"] as const)[h % 3]!,
      rcs: h % 3 === 0 ? `RCS ${company.city} ${siret.slice(0, 3)} ${siret.slice(3, 6)} ${siret.slice(6, 9)}` : "",
      rmNumber: "",
      rmDepartment: "",
      insurance: "",
      logo: "",
    },
    collect: { alias: `${slug}${h % 100000}`, printerToken: printerToken(), autoRename: false, autoFile: true },
    owners: [
      {
        id: "o1",
        firstName: "Julien",
        lastName: "Marchand",
        email: `j.marchand@${slug}.fr`,
        phone: "06 12 34 56 78",
        role: "gerant",
        active: true,
        companies: [company.id],
        lastUpdateRequest: null,
      },
      {
        id: "o2",
        firstName: "Claire",
        lastName: "Durand",
        email: `c.durand@${slug}.fr`,
        phone: "07 98 76 54 32",
        role: "associe",
        active: h % 2 === 1,
        companies: [company.id, COMPANIES[(h + 1) % COMPANIES.length]!.id],
        lastUpdateRequest: null,
      },
    ],
    guests: [],
  };
}
