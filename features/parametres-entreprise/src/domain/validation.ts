import { isFrenchPostalCode } from "@casier/core/validation";

import type { CompanyInfo } from "./company";

/*
 * Contrôles et formats des champs de la fiche entreprise (règles françaises : SIRET, TVA, NAF…). Code postal et IBAN :
 * `@casier/core/validation` et `@casier/core/iban`.
 */

/** Numéro de TVA intracommunautaire français déduit du SIREN (9 premiers chiffres du SIRET). */
export const vatFromSiret = (siret: string) => {
  const siren = Number(siret.replace(/\s/g, "").slice(0, 9));
  const key = (12 + 3 * (siren % 97)) % 97;
  return `FR${String(key).padStart(2, "0")}${String(siren).padStart(9, "0")}`;
};

export const isPhone = (v: string) => /^(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/.test(v.trim());
export const isNaf = (v: string) => /^\d{2}\.\d{2}[A-Z]$/.test(v.trim().toUpperCase());
export const isVat = (v: string) => /^FR[0-9A-Z]{2}\d{9}$/.test(v.replace(/\s/g, "").toUpperCase());
export const isBic = (v: string) =>
  /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(v.replace(/\s/g, "").toUpperCase());

export const formatSiret = (v: string) => v.replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, "$1 $2 $3 $4");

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
    [!isNaf(info.naf), "naf"],
    [info.category === "commercant" && !info.rcs.trim(), "rcs"],
    [info.category === "artisan" && !info.rmNumber.trim(), "rmNumber"],
    [info.category === "artisan" && !info.rmDepartment.trim(), "rmDepartment"],
    [info.category === "artisan" && !info.insurance.trim(), "insurance"],
  ];
  return missing.filter(([m]) => m).map(([, field]) => field);
}
