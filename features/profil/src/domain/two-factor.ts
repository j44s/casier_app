/*
 * Double authentification (2FA), maquette : aucun vrai secret TOTP n'est vérifié, la saisie d'un code à 6 chiffres
 * suffit (simulation). Les codes de secours ne quittent jamais cet écran (exclus de l'export des données personnelles).
 */

export type TwoFactorMethod = "app" | "sms";

export type TwoFactorState = {
  method: TwoFactorMethod;
  enabledAt: string;
  /** Codes de secours encore utilisables (usage unique). */
  backupCodes: string[];
};

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));

/** Clé secrète TOTP fictive (base32, 32 caractères), affichée par groupes de 4. */
export const generateSecret = () =>
  Array.from(random(32), (b) => BASE32[b % 32])
    .join("")
    .replace(/(.{4})/g, "$1 ")
    .trim();

/** 10 codes de secours « xxxx-xxxx ». */
export const generateBackupCodes = () =>
  Array.from({ length: 10 }, () => {
    const digits = Array.from(random(8), (b) => "0123456789abcdefghjkmnpqrstuvwxyz"[b % 33]).join("");
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  });
