"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { createLocalStore } from "@casier/core/store";

/*
 * Expiration de la session pour inactivité (maquette : tout se passe dans le navigateur).
 *
 * On enregistre l'heure d'expiration (ms) : chaque activité la repousse, et les onglets la partagent (localStorage),
 * si bien qu'une activité dans un onglet garde les autres ouverts. `null` : aucune session en cours de décompte.
 * Pour une vraie API, c'est le serveur qui fait foi (jeton à durée de vie courte, rafraîchi tant qu'on est actif).
 */

/** Inactivité au-delà de laquelle la session est fermée (court : maquette en développement). */
export const SESSION_IDLE_MINUTES = 10;
const IDLE_MS = SESSION_IDLE_MINUTES * 60_000;
/** Avertissement affiché avant l'expiration. */
export const SESSION_WARNING_SECONDS = 60;
const WARNING_MS = SESSION_WARNING_SECONDS * 1000;
/** Une activité ne réécrit l'heure d'expiration que si elle la repousse d'au moins ce délai (évite d'écrire à chaque mouvement). */
const TOUCH_STEP_MS = 10_000;

const expiresAtStore = createLocalStore<number | null>({
  key: "casier.session.expiresAt",
  initial: null,
  parse: (v) => (typeof v === "number" && Number.isFinite(v) ? v : null),
});

/** Démarre (ou relance) le décompte : appelé à la connexion et par « Rester connecté ». */
export const startSessionTimer = () => expiresAtStore.set(Date.now() + IDLE_MS);

/** Démarre le décompte s'il n'y en a pas (session ouverte avant cette fonctionnalité, ou par le script de capture). */
export const ensureSessionTimer = () => {
  if (expiresAtStore.get() === null) startSessionTimer();
};

/** Arrête le décompte : appelé à la déconnexion. */
export const stopSessionTimer = () => expiresAtStore.set(null);

/**
 * Activité de l'utilisateur : repousse l'expiration, sauf pendant l'avertissement (il faut alors choisir
 * explicitement « Rester connecté ») et une fois la session expirée.
 */
export function touchSession() {
  const now = Date.now();
  const at = expiresAtStore.get();
  if (at === null || at - now <= WARNING_MS) return;
  if (now + IDLE_MS - at >= TOUCH_STEP_MS) expiresAtStore.set(now + IDLE_MS);
}

/**
 * Outils de test de l'expiration (boutons du profil) : seulement si `NEXT_PUBLIC_SESSION_TEST_TOOLS=true` dans le
 * `.env` de `app`. Absente ou autre valeur : masqués (production). Valeur figée à la compilation (`NEXT_PUBLIC_`),
 * d'où la lecture littérale de `process.env.…` (une lecture dynamique ne serait pas remplacée par Next.js).
 */
export const SESSION_TEST_TOOLS = process.env.NEXT_PUBLIC_SESSION_TEST_TOOLS === "true";

/** Test : la session expire tout de suite. */
export const expireSessionNow = () => expiresAtStore.set(Date.now());

/** Test : la session expire dans une minute, ce qui affiche l'avertissement. */
export const expireSessionSoon = () => expiresAtStore.set(Date.now() + WARNING_MS);

type SessionStatus = "idle" | "active" | "warning" | "expired";

/**
 * État de la session, recalculé chaque seconde : `remaining` en millisecondes (null sans décompte).
 * - `idle` : aucun décompte (pas encore démarré) ;
 * - `active` : plus de `SESSION_WARNING_SECONDS` restantes ;
 * - `warning` : avertissement à afficher ;
 * - `expired` : délai dépassé.
 */
export function useSessionExpiry(): { status: SessionStatus; remaining: number | null } {
  const expiresAt = useSyncExternalStore(expiresAtStore.subscribe, expiresAtStore.get, () => expiresAtStore.initial);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  // Premier rendu (serveur, puis hydratation) : pas d'heure courante, donc pas de décompte affiché.
  if (expiresAt === null || now === null) return { status: "idle", remaining: null };
  const remaining = Math.max(expiresAt - now, 0);
  const status = remaining === 0 ? "expired" : remaining <= WARNING_MS ? "warning" : "active";
  return { status, remaining };
}

/** Durée restante lisible : « 9:05 ». */
export const formatRemaining = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
