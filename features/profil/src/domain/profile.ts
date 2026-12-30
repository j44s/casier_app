/** Règles de l'écran « Mon profil » : validation, complétude. Les libellés sont dans `i18n/` (ADR 0009). */

/** Côté (px) de la photo de profil enregistrée, et poids maximal du fichier choisi. */
export const PHOTO_SIZE = 256;
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

const DAY = 86_400_000;

export const isValidPhone = (v: string) => /^\+?[0-9][0-9 .-]{7,19}$/.test(v.trim());

/** Ce qui compte pour la complétude du profil (champs de `Profile`, @casier/account). */
type ProfileFacts = { avatar: string | null; jobTitle: string; phone: string; passwordChangedAt: string };

/** Étapes à faire (`id` : libellé `summary.checklist.<id>`, espace de noms « profil »). */
type CompletionStep = "photo" | "jobTitle" | "phone" | "twoFactor" | "password";

/** Étapes du profil et pourcentage de complétude. Nom et e-mail (obligatoires) comptent comme deux étapes faites. */
export function profileCompletion(profile: ProfileFacts, twoFactorEnabled: boolean, now = Date.now()) {
  const checklist: { id: CompletionStep; done: boolean }[] = [
    { id: "photo", done: Boolean(profile.avatar) },
    { id: "jobTitle", done: Boolean(profile.jobTitle.trim()) },
    { id: "phone", done: Boolean(profile.phone.trim()) },
    { id: "twoFactor", done: twoFactorEnabled },
    {
      id: "password",
      done: now - new Date(profile.passwordChangedAt).getTime() < 182 * DAY,
    },
  ];
  const completion = Math.round(((2 + checklist.filter((c) => c.done).length) / (2 + checklist.length)) * 100);
  return { checklist, completion };
}

/** Appareil connecté au compte (liste « Sessions actives »). La session courante s'affiche « Ce navigateur ». */
export type ActiveSession = {
  id: string;
  /** Appareil et navigateur (noms de produits, non traduits) ; absent pour la session courante. */
  device?: string;
  city?: string;
  /** Dernière activité (ISO). */
  lastActiveAt: string;
  kind: "desktop" | "phone" | "laptop";
  current?: boolean;
};
