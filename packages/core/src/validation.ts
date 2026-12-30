/** Adresse e-mail : volontairement simple (un « @ » et un domaine avec un point). */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (value: string) => EMAIL_RE.test(value);

/** Code postal français : cinq chiffres (espaces autour ignorés). */
export const isFrenchPostalCode = (value: string) => /^\d{5}$/.test(value.trim());
