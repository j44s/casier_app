/* IBAN : saisie, contrôle (clé ISO 13616, modulo 97), affichage par groupes de quatre et masqué. Module pur. */

/** Sans espaces ni tirets, en majuscules. */
export const normalizeIban = (s: string) => s.replace(/[\s-]/g, "").toUpperCase();

/** IBAN valide : 15 à 34 caractères (27 pour la France), clé modulo 97. */
export function isValidIban(input: string): boolean {
  const iban = normalizeIban(input);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  if (iban.startsWith("FR") && iban.length !== 27) return false;
  const moved = iban.slice(4) + iban.slice(0, 4);
  let rest = 0;
  for (const c of moved) {
    const v = /\d/.test(c) ? c : String(c.charCodeAt(0) - 55);
    for (const digit of v) rest = (rest * 10 + Number(digit)) % 97;
  }
  return rest === 1;
}

/** « FR76 3000 6000 0112 3456 7890 189 » */
export const formatIban = (s: string) => normalizeIban(s).replace(/(.{4})(?=.)/g, "$1 ");

/** « FR76 •••• •••• 0189 » ; « » pour un IBAN vide. */
export const maskIban = (s: string) => {
  const iban = normalizeIban(s);
  return iban ? `${iban.slice(0, 4)} •••• •••• ${iban.slice(-4)}` : "";
};
