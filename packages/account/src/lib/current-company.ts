"use client";

import { type Company, companyById } from "@casier/core/companies";

import { useCurrentAccount } from "./profile-store";

/*
 * Entreprise ouverte dans l'espace entreprise (choisie dans la barre latérale avec `pickCompany`), partagée entre les
 * écrans. Gardée en mémoire le temps de la visite ; tant que rien n'est choisi, c'est l'entreprise favorite du profil,
 * ou la première entreprise de la personne. Seules les entreprises dont la personne fait partie sont possibles.
 */
export { pickCompany } from "./profile-store";

export function useCurrentCompany(): Company {
  return companyById(useCurrentAccount().companyId)!;
}

/** Entreprises de la personne connectée, avec son rôle dans chacune. */
export function useMyCompanies() {
  const account = useCurrentAccount();
  return account.memberships.flatMap((m) => {
    const company = companyById(m.company);
    return company ? [{ company, role: m.role }] : [];
  });
}
