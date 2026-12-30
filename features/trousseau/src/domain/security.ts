/**
 * Code de sécurité du trousseau et session déverrouillée : règles.
 * - Chaque compte démarre avec le code de démonstration (voir le README) ; l'utilisateur peut le remplacer par le
 *   parcours « code oublié ». D'un code choisi, on ne garde qu'une empreinte SHA-256.
 * - 3 erreurs de suite bloquent le code : il faut alors le réinitialiser (code reçu par e-mail).
 * - Déverrouillé, le trousseau se reverrouille après 15 minutes sans activité.
 */
export const CODE_LENGTH = 6;
export const MAX_ATTEMPTS = 3;
export const SESSION_MINUTES = 15;
export const SESSION_MS = SESSION_MINUTES * 60_000;

export type LockReason = "start" | "expired" | "manual";

/** Session du trousseau. */
export type VaultSession = {
  /** Dernière activité en session déverrouillée, ou null si verrouillé. */
  activeAt: number | null;
  lockReason: LockReason;
};

export type VaultSecurityState = VaultSession & {
  /** Essais restants avant blocage (0 : bloqué). */
  attemptsLeft: number;
};

export type VerifyResult = "ok" | "wrong" | "blocked";

/** La session a-t-elle dépassé le délai d'inactivité ? */
export const isExpired = (activeAt: number, now: number) => now - activeAt > SESSION_MS;

export const attemptsLeft = (used: number) => Math.max(0, MAX_ATTEMPTS - used);

/** Raison du refus d'un code, traduite par l'interface (`setup.weak.<raison>`, `setup.rule.<raison>`). */
type WeakCodeReason = "length" | "repeated" | "sequence" | "pattern";

/** Raison pour laquelle un code est refusé à la création (trop facile à deviner), sinon null. */
export function weakCodeReason(code: string): WeakCodeReason | null {
  if (!/^\d{6}$/.test(code)) return "length";
  if (/^(\d)\1+$/.test(code)) return "repeated";
  const digits = [...code].map(Number);
  const step = digits[1] - digits[0];
  if (Math.abs(step) === 1 && digits.every((d, i) => i === 0 || d - digits[i - 1] === step)) return "sequence";
  if (/^(\d\d)\1\1$/.test(code) || /^(\d\d\d)\1$/.test(code)) return "pattern";
  return null;
}

/** Règles affichées pendant la saisie : chacune est respectée si le code ne bute pas sur cette raison. */
export const CODE_RULES: { id: WeakCodeReason; test: (code: string) => boolean }[] = [
  { id: "length", test: (c) => /^\d{6}$/.test(c) },
  { id: "repeated", test: (c) => c.length === 6 && !/^(\d)\1+$/.test(c) },
  { id: "sequence", test: (c) => c.length === 6 && weakCodeReason(c) !== "sequence" },
  { id: "pattern", test: (c) => c.length === 6 && weakCodeReason(c) !== "pattern" },
];

/** « c•••••@example.com » */
export function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name[0]}${"•".repeat(Math.min(5, Math.max(3, name.length - 1)))}@${domain}`;
}
