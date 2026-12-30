"use client";

import { useSyncExternalStore } from "react";

import { DEFAULT_ENVIRONMENT, type EnvironmentId, ENVIRONMENTS } from "@casier/core/environments";
import { createLocalStore } from "@casier/core/store";

/*
 * Environnement choisi à l'écran de connexion (production, recette…), gardé avec la session : il est posé par
 * `signIn` et effacé par `signOut` (retour à la production). Maquette : rien ne change selon l'environnement, il est
 * seulement affiché (menu de l'avatar, profil, assistance). Pour une vraie API, il viendrait de la session.
 */
const environmentStore = createLocalStore<EnvironmentId>({
  key: "casier.session.environment",
  initial: DEFAULT_ENVIRONMENT,
  parse: (v) => ENVIRONMENTS.find((e) => e.value === v)?.value ?? DEFAULT_ENVIRONMENT,
});

/** Enregistre l'environnement de la session (connexion) ; `null` : retour à la production (déconnexion). */
export const setSessionEnvironment = (id: EnvironmentId | null) =>
  id ? environmentStore.set(id) : environmentStore.reset();

/** Environnement de la session en cours. */
export const useSessionEnvironment = (): EnvironmentId =>
  useSyncExternalStore(environmentStore.subscribe, environmentStore.get, () => environmentStore.initial);
