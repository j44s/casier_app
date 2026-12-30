/*
 * Données de l'application enregistrées dans le navigateur (maquette) : tout le localStorage `casier.*`.
 * Avec une vraie API, l'export serait préparé côté serveur et ce fichier disparaîtrait.
 */
import { isExportable } from "../domain/export";

/** Clés exportables du compte (voir `isExportable`), triées, avec leur valeur (JSON décodé si possible). */
export function readBrowserData(accountId: string): { key: string; value: unknown }[] {
  return Object.keys(localStorage)
    .filter((k) => isExportable(k, accountId))
    .sort()
    .map((key) => {
      const raw = localStorage.getItem(key) ?? "";
      let value: unknown = raw;
      try {
        value = JSON.parse(raw);
      } catch {}
      return { key, value };
    });
}
