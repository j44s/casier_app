"use client";

import { useCallback, useSyncExternalStore } from "react";

import {
  activeCompanyId,
  companyForRole,
  DEFAULT_ACCOUNT,
  type DemoAccount,
  DEMO_ACCOUNTS,
  roleIn,
} from "@casier/core/demo-accounts";
import type { Role } from "@casier/core/roles";
import { COMPANY_COOKIE, SESSION_COOKIE, SESSION_EVENT } from "@casier/core/session";
import { createMemoryStore } from "@casier/core/store";

import type { EnvironmentId } from "@casier/core/environments";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@casier/core/i18n";

import { setSessionEnvironment } from "./session-environment";
import { startSessionTimer, stopSessionTimer } from "./session-expiry";

/** Profil modifiable (maquette : enregistré dans le navigateur, pas sur un serveur). */
export type Profile = {
  firstName: string;
  lastName: string;
  jobTitle: string;
  /** Rôle actif : celui de la personne dans l'entreprise sélectionnée (lecture seule, vient du compte). */
  role: Role;
  email: string;
  phone: string;
  /** Langue de l'interface (ADR 0009). */
  language: Locale;
  monthlySummary: boolean;
  /** Photo recadrée et réduite (data URL), ou null pour afficher les initiales. */
  avatar: string | null;
  /** Teinte du fond des initiales (OKLCH). */
  hue: number;
  /** Date de la dernière modification du mot de passe (ISO). */
  passwordChangedAt: string;
  /** Entreprise ouverte par défaut dans l'espace entreprise (id de COMPANIES), ou null. */
  favoriteCompany: string | null;
};

/** Profil de départ d'un compte de démonstration (avant toute modification). */
const profileOf = (a: DemoAccount): Profile => ({
  firstName: a.firstName,
  lastName: a.lastName,
  email: a.email,
  phone: a.phone,
  jobTitle: a.jobTitle,
  role: a.memberships[0]!.role,
  language: DEFAULT_LOCALE,
  monthlySummary: true,
  avatar: null,
  hue: a.hue,
  passwordChangedAt: "2026-08-21T10:00:00.000Z",
  // Première entreprise du compte : celle que le serveur retient aussi sans cookie d'entreprise.
  favoriteCompany: a.memberships[0]!.company,
});

const DEFAULT_PROFILE: Profile = profileOf(DEFAULT_ACCOUNT);

export const initialsOf = (p: Pick<Profile, "firstName" | "lastName">) =>
  `${p.firstName.trim()[0] ?? ""}${p.lastName.trim()[0] ?? ""}`.toUpperCase() || "?";
export const fullNameOf = (p: Pick<Profile, "firstName" | "lastName">) => `${p.firstName} ${p.lastName}`.trim();

/*
 * Pas de `createLocalStore` (@casier/core/store) ici, volontairement : la session est enregistrée en texte brut (pas
 * en JSON), elle doit rester alignée sur un cookie lu par le serveur, et `update` doit pouvoir signaler un refus du
 * navigateur (photo trop lourde). Pour une vraie API, ce fichier est remplacé par la session de l'authentification.
 *
 * Session de démonstration : l'id du compte connecté est gardé dans le navigateur.
 * Chaque compte a son propre profil enregistré, pour que les modifications de l'un ne touchent pas les autres.
 * Le rôle vient toujours du compte (rôle dans l'entreprise active) : il ne peut pas être changé depuis le profil.
 */
const SESSION_KEY = "casier.session";
/**
 * Langue du dernier compte connecté, gardée à la déconnexion : l'écran de connexion (sans session) s'affiche dans
 * cette langue plutôt que dans celle du compte par défaut (ADR 0009).
 */
const LOCALE_KEY = "casier.locale";
const profileKey = (accountId: string) => `casier.profile.${accountId}`;
const listeners = new Set<() => void>();
let cachedRaw: string | undefined;
let cached = DEFAULT_PROFILE;

/**
 * Entreprise choisie dans la barre latérale, gardée en mémoire le temps de la visite ; sans choix, c'est la favorite
 * du profil (ou la première entreprise de la personne). Le rôle actif en dépend.
 */
const pickedCompany = createMemoryStore<string | null>(null);

/** Compte connecté, avec son rôle et son entreprise actifs. */
type ActiveAccount = DemoAccount & { role: Role; companyId: string };

/** Compte de la session ouverte, ou undefined sans session. */
function sessionAccount(): DemoAccount | undefined {
  let id: string | null = null;
  try {
    id = localStorage.getItem(SESSION_KEY);
  } catch {}
  return DEMO_ACCOUNTS.find((a) => a.id === id);
}

function currentAccount(): DemoAccount {
  return sessionAccount() ?? DEFAULT_ACCOUNT;
}

/** Favorite enregistrée dans le profil du compte (sans passer par `read`, qui dépend du rôle actif). */
function storedFavorite(account: DemoAccount): string | null {
  try {
    const raw = localStorage.getItem(profileKey(account.id));
    const favorite = raw ? (JSON.parse(raw) as Partial<Profile>).favoriteCompany : undefined;
    return favorite === undefined ? profileOf(account).favoriteCompany : favorite;
  } catch {
    return profileOf(account).favoriteCompany;
  }
}

let cachedActive: ActiveAccount | undefined;
function activeAccount(): ActiveAccount {
  const account = currentAccount();
  const companyId = activeCompanyId(account, pickedCompany.get(), storedFavorite(account));
  if (cachedActive?.id !== account.id || cachedActive.companyId !== companyId) {
    cachedActive = { ...account, companyId, role: roleIn(account, companyId)! };
  }
  return cachedActive;
}
const DEFAULT_ACTIVE: ActiveAccount = {
  ...DEFAULT_ACCOUNT,
  companyId: activeCompanyId(DEFAULT_ACCOUNT, null, DEFAULT_PROFILE.favoriteCompany),
  role: DEFAULT_PROFILE.role,
};

function lastLocale(): Locale | null {
  try {
    const value = localStorage.getItem(LOCALE_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

function read(): Profile {
  const signedIn = sessionAccount() !== undefined;
  const account = currentAccount();
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(profileKey(account.id));
  } catch {}
  // Sans session : la langue du dernier compte connecté, s'il y en a une.
  const language = signedIn ? null : lastLocale();
  const { role } = activeAccount();
  const signature = `${account.id}|${role}|${language}|${raw}`;
  if (signature === cachedRaw) return cached;
  cachedRaw = signature;
  const base = profileOf(account);
  try {
    cached = { ...base, ...(raw ? (JSON.parse(raw) as Partial<Profile>) : {}), role };
  } catch {
    cached = base;
  }
  if (language) cached = { ...cached, language };
  return cached;
}

const notify = () => listeners.forEach((cb) => cb());

const writeCookie = (name: string, value: string | null) => {
  document.cookie = value
    ? `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`
    : `${name}=; path=/; max-age=0; samesite=lax`;
};

/** Le serveur lit le compte dans un cookie (droits sur le dossier privé) : on le garde aligné sur la session. */
const writeSessionCookie = (accountId: string | null) => writeCookie(SESSION_COOKIE, accountId);

/** Le serveur déduit le rôle actif de l'entreprise : son cookie suit l'entreprise active (ou disparaît sans session). */
function syncCompanyCookie() {
  const expected = sessionAccount() ? activeAccount().companyId : null;
  const current = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${COMPANY_COOKIE}=`))
    ?.slice(COMPANY_COOKIE.length + 1);
  if ((current ? decodeURIComponent(current) : null) !== expected) writeCookie(COMPANY_COOKIE, expected);
}

/** Sélectionne l'entreprise de l'espace entreprise (le rôle actif suit). */
export function pickCompany(id: string) {
  pickedCompany.set(id);
  syncCompanyCookie();
}

function changeSession(accountId: string | null, environment: EnvironmentId | null = null, companyId?: string) {
  // Langue du compte qui quitte la session, reprise par l'écran de connexion.
  if (sessionAccount()) {
    const language = read().language;
    try {
      if (isLocale(language)) localStorage.setItem(LOCALE_KEY, language);
    } catch {}
  }
  try {
    if (accountId) localStorage.setItem(SESSION_KEY, accountId);
    else localStorage.removeItem(SESSION_KEY);
  } catch {}
  writeSessionCookie(accountId);
  // Nouvelle session : l'entreprise du rôle choisi à la connexion, sinon la favorite du compte.
  pickedCompany.set(companyId ?? null);
  syncCompanyCookie();
  // Décompte d'inactivité : relancé à chaque connexion, arrêté à la déconnexion.
  if (accountId) startSessionTimer();
  else stopSessionTimer();
  // Environnement choisi à la connexion ; retour à la production à la déconnexion.
  setSessionEnvironment(accountId ? environment : null);
  notify();
  // Les données dépendent du compte (dossier privé) : la page les recharge.
  window.dispatchEvent(new Event(SESSION_EVENT));
}

/** Une session est-elle ouverte dans ce navigateur ? (Hors React : à lire dans un effet ou un gestionnaire.) */
export const hasSession = () => sessionAccount() !== undefined;

/**
 * Ouvre la session d'un compte de démonstration. `role` (choisi à la connexion par une personne qui en a plusieurs) :
 * la session s'ouvre sur une entreprise où elle a ce rôle (sa favorite si possible).
 */
export function signIn(accountId: string, environment?: EnvironmentId, role?: Role) {
  const account = DEMO_ACCOUNTS.find((a) => a.id === accountId);
  const companyId = account && role ? companyForRole(account, role, storedFavorite(account)) : undefined;
  changeSession(accountId, environment, companyId);
}

/** Ferme la session (le compte par défaut ne sert plus qu'au rendu serveur ; les écrans renvoient à la connexion). */
export const signOut = () => changeSession(null);

function subscribe(cb: () => void) {
  // Session ouverte avant l'arrivée du cookie : on le recrée pour que le serveur voie le même compte (et on l'efface
  // sans session). Pas de comparaison avec le compte par défaut : c'est aussi un compte qu'on peut ouvrir.
  const session = sessionAccount();
  const expected = session ? `${SESSION_COOKIE}=${encodeURIComponent(session.id)}` : null;
  const cookies = document.cookie.split("; ");
  if (expected ? !cookies.includes(expected) : cookies.some((c) => c.startsWith(`${SESSION_COOKIE}=`))) {
    writeSessionCookie(session?.id ?? null);
  }
  syncCompanyCookie();
  listeners.add(cb);
  const unsubscribePicked = pickedCompany.subscribe(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    unsubscribePicked();
    window.removeEventListener("storage", cb);
  };
}

/** Compte connecté, avec son rôle et son entreprise actifs (`role` suit l'entreprise sélectionnée). */
export function useCurrentAccount(): ActiveAccount {
  return useSyncExternalStore(subscribe, activeAccount, () => DEFAULT_ACTIVE);
}

export function useProfile() {
  const profile = useSyncExternalStore(subscribe, read, () => DEFAULT_PROFILE);
  /** Enregistre les champs modifiés ; renvoie false si le navigateur refuse (photo trop lourde…). */
  const update = useCallback((patch: Partial<Profile>) => {
    try {
      const { role: _role, ...rest } = { ...read(), ...patch };
      localStorage.setItem(profileKey(currentAccount().id), JSON.stringify(rest));
    } catch {
      return false;
    }
    // La favorite peut changer l'entreprise active (quand aucune n'est choisie).
    syncCompanyCookie();
    notify();
    return true;
  }, []);
  const reset = useCallback(() => {
    try {
      localStorage.removeItem(profileKey(currentAccount().id));
    } catch {}
    notify();
  }, []);
  return { profile, update, reset };
}
