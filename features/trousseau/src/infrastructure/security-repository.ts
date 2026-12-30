/*
 * Code de sécurité et session du trousseau (maquette) : tout est dans le navigateur, par compte.
 * - `casier.trousseau.code.<compte>` (localStorage) : empreinte SHA-256 du code choisi, en hexadécimal **brut**
 *   (pas du JSON : lue et écrite directement pour rester compatible avec les codes déjà enregistrés).
 * - `casier.trousseau.attempts.<compte>` (localStorage) : nombre d'essais manqués.
 * - `casier.trousseau.session.<compte>` (sessionStorage) : horodatage de la dernière activité, session ouverte.
 * Un vrai coffre vérifierait le code côté serveur (ou dériverait une clé de chiffrement) : seul ce fichier changerait.
 */
import { toHex } from "@casier/core/bytes";
import { createLocalStore, storeFamily, type Store } from "@casier/core/store";

import { isExpired, type LockReason, type VaultSession } from "../domain/security";

/** Code de démonstration, valable pour tous les comptes tant qu'ils n'en ont pas choisi un autre. */
const DEMO_CODE = "482913";

const codeKey = (accountId: string) => `casier.trousseau.code.${accountId}`;

function readItem(storage: () => Storage, key: string) {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}
function writeItem(storage: () => Storage, key: string, value: string | null) {
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, value);
  } catch {}
}
const local = () => localStorage;
const session = () => sessionStorage;

async function digest(accountId: string, code: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`casier:${accountId}:${code}`));
  return toHex(bytes);
}

/** Enregistre l'empreinte d'un nouveau code. */
export async function saveCode(accountId: string, code: string) {
  writeItem(local, codeKey(accountId), await digest(accountId, code));
}

/** Le code saisi est-il le bon (code choisi, sinon code de démonstration) ? */
export async function checkCode(accountId: string, code: string) {
  const expected = readItem(local, codeKey(accountId)) ?? (await digest(accountId, DEMO_CODE));
  return (await digest(accountId, code)) === expected;
}

/** Essais manqués de suite (0 quand rien n'est enregistré). */
export const attemptsOf = storeFamily((accountId: string) =>
  createLocalStore<number>({
    key: `casier.trousseau.attempts.${accountId}`,
    initial: 0,
    parse: (stored) => Number(stored),
  }),
);

type SessionStore = Store<VaultSession | null> & { refresh(): void };
const sessions = new Map<string, SessionStore>();

/**
 * Session d'un compte (`null` côté serveur). Adaptateur fait main : la session vit dans le sessionStorage (fermer
 * l'onglet reverrouille), et la raison du verrouillage seulement en mémoire. L'expiration est vérifiée à chaque
 * lecture ; `refresh` relit l'état (appelé chaque seconde tant que le trousseau est ouvert).
 */
export function sessionOf(accountId: string) {
  let store = sessions.get(accountId);
  if (!store) sessions.set(accountId, (store = createSessionStore(accountId)));
  return store;
}

function createSessionStore(accountId: string): SessionStore {
  const key = `casier.trousseau.session.${accountId}`;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  /** Raison du dernier verrouillage (null : aucun depuis l'ouverture de la page). */
  let reason: Exclude<LockReason, "start"> | null = null;
  let snapshot: VaultSession | null = null;

  const get = (): VaultSession | null => {
    if (typeof window === "undefined") return null;
    const raw = Number(readItem(session, key));
    let activeAt = raw > 0 ? raw : null;
    if (activeAt && isExpired(activeAt, Date.now())) {
      activeAt = null;
      reason ??= "expired";
    }
    const lockReason = reason ?? "start";
    if (snapshot?.activeAt === activeAt && snapshot.lockReason === lockReason) return snapshot;
    return (snapshot = { activeAt, lockReason });
  };

  const set: Store<VaultSession | null>["set"] = (next) => {
    const value = typeof next === "function" ? next(get()) : next;
    if (value?.activeAt) {
      // Ouverture ou activité : une session ouverte n'a pas de raison de verrouillage.
      if (value.lockReason === "start") reason = null;
      writeItem(session, key, String(value.activeAt));
    } else {
      reason = value && value.lockReason !== "start" ? value.lockReason : null;
      writeItem(session, key, null);
    }
    notify();
  };

  return {
    initial: null,
    get,
    set,
    reset: () => set(null),
    refresh: notify,
    subscribe(listener) {
      listeners.add(listener);
      window.addEventListener("storage", listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
      };
    },
  };
}
