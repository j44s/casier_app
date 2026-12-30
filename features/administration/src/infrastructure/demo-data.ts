/*
 * Données fictives de l'écran « Administration » (maquette) : graines fixes, rendu identique côté serveur et navigateur.
 * Les comptes de démonstration (@casier/core/demo-accounts) sont en tête des utilisateurs.
 * À supprimer quand les données viendront d'une vraie API (voir README, « Migration »).
 */
import { DEMO_ACCOUNTS, rolesOf } from "@casier/core/demo-accounts";
import { DOMAINS, digits, FIRST, LAST, LEGAL_FORMS, pick, seeded, slug, TRADES } from "@casier/core/mock";
import type { Role } from "@casier/core/roles";

import type { AdminCompany, Collaborator, CollaboratorStatus, Contact } from "../domain/admin";

/* ---------- entreprises ---------- */

export const ADMIN_COMPANIES: AdminCompany[] = (() => {
  const r = seeded(7);
  return Array.from({ length: 57 }, (_, i) => {
    const last = pick(r, LAST);
    const legalForm = pick(r, LEGAL_FORMS);
    const name = r() < 0.5 ? `${pick(r, TRADES)} ${last}` : `${last} ${legalForm === "EI" ? "" : legalForm}`.trim();
    return {
      id: `c${i}`,
      fileNumber: String(100000 + Math.floor(r() * 80000)),
      name,
      email: `contact@${slug(name)}.${pick(r, ["fr", "com", "org"])}`,
      siret: `${1 + Math.floor(r() * 8)}${digits(r, 13)}`,
      legalForm,
      adminManagement: r() < 0.35,
    };
  });
})();

/* ---------- utilisateurs ---------- */

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/** Les comptes de démonstration, en tête de liste : modifier leurs droits change ce qu'ils voient en se connectant. */
const DEMO_USERS: Collaborator[] = DEMO_ACCOUNTS.map((a, i) => ({
  id: a.id,
  demo: true,
  matricule: String(1 + i).padStart(4, "0"),
  firstName: a.firstName,
  lastName: a.lastName,
  email: a.email,
  // Rôle principal (le plus large) : le rôle réel dépend de l'entreprise (`memberships` du compte).
  role: rolesOf(a)[0]!,
  status: "actif",
  entryDate: "2024-03-01",
  exitDate: "",
}));

export const COLLABORATORS: Collaborator[] = (() => {
  const r = seeded(42);
  const used = new Set<number>();
  return [
    ...DEMO_USERS,
    ...Array.from({ length: 43 }, (_, i): Collaborator => {
      let m = 1000 + Math.floor(r() * 400);
      while (used.has(m)) m++;
      used.add(m);
      const firstName = pick(r, FIRST);
      const lastName = pick(r, LAST);
      const x = r();
      const status: CollaboratorStatus = x < 0.75 ? "actif" : x < 0.9 ? "invitation" : "inactif";
      const roll = r();
      const role: Role | null = roll < 0.6 ? "collaborateur" : roll < 0.8 ? "adherent" : roll < 0.92 ? "invite" : null;
      const hasEntry = status !== "invitation" && r() < 0.7;
      const entry = new Date(Date.UTC(2018 + Math.floor(r() * 8), Math.floor(r() * 12), 1 + Math.floor(r() * 28)));
      const exit = new Date(entry.getTime() + (200 + Math.floor(r() * 900)) * 86_400_000);
      return {
        id: `p${i}`,
        matricule: String(m),
        firstName,
        lastName,
        email: `${slug(firstName)}.${slug(lastName)}@${pick(r, DOMAINS)}`,
        role,
        status,
        entryDate: hasEntry ? isoDay(entry) : "",
        exitDate: hasEntry && status === "inactif" ? isoDay(exit) : "",
      };
    }),
  ];
})();

/* ---------- contacts ---------- */

export const CONTACTS: Contact[] = (() => {
  const r = seeded(2026);
  return Array.from({ length: 64 }, (_, i) => {
    const firstName = pick(r, FIRST);
    const lastName = pick(r, LAST);
    return {
      id: `k${i}`,
      firstName,
      lastName,
      email: r() < 0.9 ? `${slug(firstName)}.${slug(lastName)}${i}@${pick(r, DOMAINS)}` : "",
      phone: r() < 0.85 ? `0${pick(r, ["6", "7"])}${digits(r, 8)}` : "",
      deletable: r() < 0.8,
    };
  });
})();
