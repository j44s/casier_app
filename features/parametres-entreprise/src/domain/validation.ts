import { isFrenchPostalCode, isNafCode, stripWhitespace } from "@casier/core/validation";

import type { CompanyInfo } from "./company";

/*
 * Contrôles et formats propres à la fiche entreprise (TVA déduite du SIRET, format SIRET, champs obligatoires).
 * Règles de saisie et validations communes : `@casier/core/validation` et `@casier/core/iban`.
 */

/** Numéro de TVA intracommunautaire français déduit du SIREN (9 premiers chiffres du SIRET). */
export const vatFromSiret = (siret: string) => {
  const siren = Number(stripWhitespace(siret).slice(0, 9));
  const key = (12 + 3 * (siren % 97)) % 97;
  return `FR${String(key).padStart(2, "0")}${String(siren).padStart(9, "0")}`;
};

/** Champs obligatoires de la fiche (identifiants : l'interface affiche leur libellé). */
export type RequiredField = keyof Pick<
  CompanyInfo,
  | "tradeName"
  | "address"
  | "postalCode"
  | "city"
  | "email"
  | "phone"
  | "naf"
  | "rcs"
  | "rmNumber"
  | "rmDepartment"
  | "insurance"
>;

/** Champs obligatoires manquants (selon la catégorie). */
export function missingFields(info: CompanyInfo): RequiredField[] {
  const missing: [boolean, RequiredField][] = [
    [!info.tradeName.trim(), "tradeName"],
    [!info.address.trim(), "address"],
    [!isFrenchPostalCode(info.postalCode), "postalCode"],
    [!info.city.trim(), "city"],
    [!info.email.trim(), "email"],
    [!info.phone.trim(), "phone"],
    [!isNafCode(info.naf), "naf"],
    [info.category === "commercant" && !info.rcs.trim(), "rcs"],
    [info.category === "artisan" && !info.rmNumber.trim(), "rmNumber"],
    [info.category === "artisan" && !info.rmDepartment.trim(), "rmDepartment"],
    [info.category === "artisan" && !info.insurance.trim(), "insurance"],
  ];
  return missing.filter(([m]) => m).map(([, field]) => field);
}
