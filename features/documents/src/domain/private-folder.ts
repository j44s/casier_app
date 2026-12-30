import { isMaintainer, type Role } from "@casier/core/roles";
import type { Item } from "./item";

/**
 * Deux espaces de documents, chacun avec sa propre arborescence complète
 * (dossiers racine client / fournisseur / banque, « Documents à classer »…) :
 * - « partagé » : visible par tous les comptes (cabinet, adhérent, invités) ;
 * - « privé » : réservé à l'adhérent.
 * La règle est appliquée par le serveur (server/storage.ts) : le contenu privé n'est jamais envoyé aux autres rôles.
 */
const SPACES = ["shared", "private"] as const;
export type DocSpace = (typeof SPACES)[number];
/* Nom et description de chaque espace : `spaces.<espace>` de l'espace de noms « documents ». */

export const spaceOf = (it: Pick<Item, "space">): DocSpace => it.space ?? "shared";
export const isDocSpace = (v: unknown): v is DocSpace => SPACES.includes(v as DocSpace);

export const canSeePrivate = (role: Role) => role === "adherent" || isMaintainer(role);
