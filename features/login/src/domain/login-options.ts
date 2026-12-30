import { type EnvironmentId, ENVIRONMENTS } from "@casier/core/environments";
import { type Role, ROLES } from "@casier/core/roles";

/** Environnement proposé à la connexion. */
type LoginEnvironment = { id: EnvironmentId; label: string };
/** Rôle proposé à la connexion, avec le nom des entreprises où la personne l'a. */
export type LoginRole = { id: Role; companies: string[] };
/** Ce que l'écran de connexion propose pour un identifiant (réponse de `GET /api/login-options`). */
export type LoginOptions = { environments: LoginEnvironment[]; roles: LoginRole[] };

const isRole = (v: unknown): v is Role => ROLES.some((r) => r.value === v);

/** Garde de la réponse de l'API : seuls les environnements et rôles connus de l'application sont retenus. */
export function parseLoginOptions(data: unknown): LoginOptions {
  const raw = (data ?? {}) as { environments?: unknown; roles?: unknown };
  const environments = (Array.isArray(raw.environments) ? raw.environments : []).flatMap((e) => {
    const known = ENVIRONMENTS.find((env) => env.value === (e as { id?: unknown })?.id);
    if (!known) return [];
    const label = (e as { label?: unknown }).label;
    return [{ id: known.value, label: typeof label === "string" && label ? label : known.label }];
  });
  const roles = (Array.isArray(raw.roles) ? raw.roles : []).flatMap((r) => {
    const { id, companies } = (r ?? {}) as { id?: unknown; companies?: unknown };
    if (!isRole(id)) return [];
    return [{ id, companies: Array.isArray(companies) ? companies.filter((c) => typeof c === "string") : [] }];
  });
  return { environments, roles };
}
