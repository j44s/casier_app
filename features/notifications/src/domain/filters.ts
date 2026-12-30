/** Filtres de la liste des notifications (recherche, statut, facettes, période) : règles pures. */
import { localDay } from "@casier/core/dates";

import { type AppNotification, companyKey } from "./notification";
import { foldText } from "@casier/core/text";

type Status = "all" | "unread";
export type Filters = {
  query: string;
  status: Status;
  companies: string[];
  types: string[];
  domains: string[];
  /** Jours au format AAAA-MM-JJ ; vides : pas de limite. */
  period: { from: string; to: string };
};
/** Filtres à choix multiple, dont on compte les résultats par option. */
export type FacetKey = "companies" | "types" | "domains";

const norm = (v: string) => foldText(v).trim();

/**
 * Vrai si la notification passe tous les filtres, sauf `except` (pour compter les options d'un filtre).
 * `searchText` donne le texte où chercher (texte, entreprise, type, domaine), dans la langue de l'interface.
 */
export function matches(n: AppNotification, f: Filters, searchText: (n: AppNotification) => string, except?: FacetKey) {
  if (f.status === "unread" && !n.unread) return false;
  if (except !== "companies" && f.companies.length && !f.companies.includes(companyKey(n))) return false;
  if (except !== "types" && f.types.length && !f.types.includes(n.type)) return false;
  if (except !== "domains" && f.domains.length && !f.domains.includes(n.domain)) return false;
  if (f.period.from || f.period.to) {
    const day = localDay(new Date(n.date));
    if ((f.period.from && day < f.period.from) || (f.period.to && day > f.period.to)) return false;
  }
  const q = norm(f.query);
  if (q && !norm(searchText(n)).includes(q)) return false;
  return true;
}
