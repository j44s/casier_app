/* Client HTTP de `GET /api/login-options` (handler dans server/routes/login-options.ts). */
import { type LoginOptions, parseLoginOptions } from "../domain/login-options";

/** Environnements et rôles proposés pour l'identifiant saisi à l'étape 1. */
export async function fetchLoginOptions(identifier: string): Promise<LoginOptions> {
  const res = await fetch(`/api/login-options?${new URLSearchParams({ identifiant: identifier })}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseLoginOptions(await res.json());
}
