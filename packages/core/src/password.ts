/** Caractères refusés car souvent utilisés dans les tentatives d’injection (SQL, HTML, shell). */
const FORBIDDEN_PASSWORD_CHARS = /['"`;\\<>]/;

type PasswordRule = "length" | "upper" | "lower" | "digit" | "forbidden";

/**
 * Règles affichées une à une (liste de contrôle). `id` donne le libellé traduit
 * (`t("password.rules.<id>")`, espace « common ») ; `label` est le libellé français, gardé pour les écrans pas encore
 * traduits (ADR 0009).
 */
export const PASSWORD_RULES: { id: PasswordRule; label: string; test: (v: string) => boolean }[] = [
  { id: "length", label: "8 caractères minimum", test: (v) => v.length >= 8 },
  { id: "upper", label: "Une majuscule", test: (v) => /[A-Z]/.test(v) },
  { id: "lower", label: "Une minuscule", test: (v) => /[a-z]/.test(v) },
  { id: "digit", label: "Un chiffre", test: (v) => /[0-9]/.test(v) },
  { id: "forbidden", label: "Aucun des caractères ' \" ` ; \\ < >", test: (v) => !FORBIDDEN_PASSWORD_CHARS.test(v) },
];

export const isValidPassword = (v: string) => PASSWORD_RULES.every((r) => r.test(v));
