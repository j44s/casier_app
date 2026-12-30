/*
 * Persistance (maquette) : les données bancaires de chaque entreprise dans le navigateur, et l'agrégateur Bridge
 * simulé (délais réseau, comptes de démonstration). Seul fichier à remplacer pour brancher Bridge et une vraie API
 * (voir README, « Migration »).
 */
import { hashString } from "@casier/core/mock";
import { createLocalStore, storeFamily } from "@casier/core/store";

import type { Bank, BankAccount, BankConnection } from "../domain/bank";
import { DEFAULT_SETTINGS, EMPTY_STATE, type BanqueState } from "../domain/state";
import { demoAccountsFor, demoState } from "./demo-data";

export const banqueOf = storeFamily((companyId: string) =>
  createLocalStore<BanqueState>({
    key: `casier.banque.v1.${companyId}`,
    initial: EMPTY_STATE,
    seed: () => demoState(new Date()),
    parse: (stored) => {
      const s = stored as Partial<BanqueState>;
      return { ...EMPTY_STATE, ...s, settings: { ...DEFAULT_SETTINGS, ...s.settings } };
    },
  }),
);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Connexion à une banque par Bridge (redirection, consentement) : renvoie la connexion et ses comptes. */
export async function connectBank(bank: Bank): Promise<{ connection: BankConnection; accounts: BankAccount[] }> {
  await wait(1800);
  const id = `conn-${bank.id}-${Date.now().toString(36)}`;
  return {
    connection: { id, bankId: bank.id, sync: true, status: "synced", lastSync: new Date().toISOString() },
    accounts: demoAccountsFor(id, hashString(id)),
  };
}

/** Relève des comptes d'une connexion (aucun nouveau mouvement dans la démonstration). */
export async function syncConnection(): Promise<string> {
  await wait(1200);
  return new Date().toISOString();
}

/** Étapes d'un virement initié par Bridge : redirection vers la banque, puis exécution. */
export const bridgeRedirect = () => wait(1600);
export const bridgeExecute = () => wait(2200);

/** Code d'authentification forte accepté par la banque simulée. */
export const DEMO_SCA_CODE = "123456";
