/**
 * Texte comparable pour la recherche : sans accents ni signes diacritiques, en minuscules (« Élodie » → « elodie »).
 * Ne retire pas les espaces de bord : `.trim()` chez l'appelant si besoin.
 */
export const foldText = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
