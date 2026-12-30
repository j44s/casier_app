/** Environnements de connexion (choisis à l'écran de connexion). */
export const ENVIRONMENTS = [
  { value: "production", label: "Production" },
  { value: "preproduction", label: "Préproduction" },
  { value: "recette", label: "Recette" },
  { value: "developpement", label: "Développement" },
] as const;

export type EnvironmentId = (typeof ENVIRONMENTS)[number]["value"];

/**
 * Environnement par défaut (avant connexion, ou côté serveur). Celui de la session en cours, choisi à la connexion,
 * se lit avec `useSessionEnvironment()` de `@casier/account/lib/session-environment`.
 */
export const DEFAULT_ENVIRONMENT: EnvironmentId = "production";

export const environmentInfo = (id: EnvironmentId) => ENVIRONMENTS.find((e) => e.value === id)!;
