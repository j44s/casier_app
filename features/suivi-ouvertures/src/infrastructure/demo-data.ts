/*
 * Données fictives de l'écran « Suivi des ouvertures » (maquette).
 * Graine fixe et date de référence fixe : rendu identique côté serveur et navigateur.
 * À supprimer quand les données viendront d'une vraie API (voir README, « Migration »).
 */
import { DOMAINS, FIRST, LAST, LEGAL_FORMS, pick, seeded, slug, TRADES } from "@casier/core/mock";

import {
  type Collection,
  type Dossier,
  type Invitation,
  type InvitationStatus,
  type Owner,
  type OwnerStatus,
  PIECE_KINDS,
  type PieceStatus,
  type Recipient,
} from "../domain/openings";

const REF = Date.UTC(2026, 11, 10);
const DAY = 86_400_000;
const daysAgo = (n: number) => new Date(REF - n * DAY).toISOString().slice(0, 10);

/* ---------- dossiers et propriétaires ---------- */

export const DOSSIERS: Dossier[] = (() => {
  const r = seeded(314);
  const used = new Set<string>();
  return Array.from({ length: 74 }, (_, i) => {
    let fileNumber = String(100100 + Math.floor(r() * 70000));
    while (used.has(fileNumber)) fileNumber = String(Number(fileNumber) + 1);
    used.add(fileNumber);
    const last = pick(r, LAST);
    const legalForm = pick(r, LEGAL_FORMS);
    const name = r() < 0.45 ? `${pick(r, TRADES)} ${last}` : last;
    const age = 30 + Math.floor(r() * 1800);
    const x = r();
    const count = x < 0.12 ? 0 : x < 0.7 ? 1 : x < 0.92 ? 2 : 3;
    const profile = r(); // tendance du dossier : plutôt ouvert, en cours ou en retard
    const owners: Owner[] = Array.from({ length: count }, (_, j) => {
      const firstName = pick(r, FIRST);
      const lastName = j === 0 ? last : pick(r, LAST);
      const y = r();
      const status: OwnerStatus =
        profile < 0.55
          ? y < 0.85
            ? "actif"
            : "invite"
          : profile < 0.8
            ? y < 0.4
              ? "actif"
              : "invite"
            : "non-invite";
      const invited = Math.max(1, age - 2 - Math.floor(r() * 20));
      const activated = Math.max(0, invited - 1 - Math.floor(r() * 10));
      return {
        id: `${i}-${j}`,
        firstName,
        lastName,
        email: `${slug(firstName)}.${slug(lastName)}@${pick(r, DOMAINS)}`,
        status,
        invitedAt: status === "non-invite" ? "" : daysAgo(invited),
        activatedAt: status === "actif" ? daysAgo(activated) : "",
        lastLogin: status === "actif" ? daysAgo(Math.floor(r() * Math.min(activated + 1, 90))) : "",
      };
    });
    return { id: `d${i}`, fileNumber, name, legalForm, importDate: daysAgo(age), owners };
  });
})();

/* ---------- collectes d'adhésion ---------- */

export const COLLECTIONS: Collection[] = (() => {
  const r = seeded(99);
  return Array.from({ length: 19 }, (_, i) => {
    const last = pick(r, LAST);
    const company = r() < 0.5 ? `${pick(r, TRADES)} ${last}` : `${last} ${pick(r, LEGAL_FORMS)}`;
    const firstName = pick(r, FIRST);
    const approved = i >= 8;
    const updated = approved ? 20 + Math.floor(r() * 900) : Math.floor(r() * 45);
    const started = updated + 3 + Math.floor(r() * 30);
    const pieces: Collection["pieces"] = PIECE_KINDS.map((kind) => {
      if (approved) return { kind, status: "validee", updatedAt: daysAgo(updated + Math.floor(r() * 3)) };
      const y = r();
      const status: PieceStatus = y < 0.45 ? "validee" : y < 0.7 ? "a-valider" : y < 0.93 ? "manquante" : "refusee";
      return { kind, status, updatedAt: status === "manquante" ? "" : daysAgo(updated + Math.floor(r() * 5)) };
    });
    return {
      id: `a${i}`,
      company,
      contact: `${firstName} ${last}`,
      email: `${slug(firstName)}.${slug(last)}@${pick(r, DOMAINS)}`,
      startedAt: daysAgo(started),
      updatedAt: daysAgo(updated),
      approved,
      pieces,
    };
  });
})();

/* ---------- invitations ---------- */

export const INVITATIONS: Invitation[] = (() => {
  const r = seeded(512);
  return Array.from({ length: 14 }, (_, i) => {
    const last = pick(r, LAST);
    const x = r();
    const status: InvitationStatus = x < 0.3 ? "erreur" : x < 0.7 ? "prete" : "envoyee";
    const count = r() < 0.75 ? 1 : 2;
    const recipients: Recipient[] = Array.from({ length: count }, (_, j) => {
      const firstName = pick(r, FIRST);
      const lastName = j === 0 ? last : pick(r, LAST);
      const broken = status === "erreur" && j === 0;
      return {
        id: `${i}-${j}`,
        name: `${firstName} ${lastName}`,
        email: broken
          ? r() < 0.5
            ? ""
            : `${slug(firstName)}.${slug(lastName)}@${pick(r, DOMAINS).replace(".", "")}`
          : `${slug(firstName)}.${slug(lastName)}@${pick(r, DOMAINS)}`,
      };
    });
    if (status === "erreur") {
      recipients[0].error = recipients[0].email ? "invalid" : "missing";
    }
    return {
      id: `i${i}`,
      fileNumber: String(100000 + Math.floor(r() * 80000)),
      name: `${last}${r() < 0.3 ? ` ${pick(r, LEGAL_FORMS)}` : ""}`,
      date: daysAgo(Math.floor(r() * 160)),
      status,
      recipients,
    };
  });
})();
