/*
 * Consentement aux cookies (maquette) : le choix est seulement enregistré, aucune mesure d'audience n'est faite.
 * Dans un cookie, pas dans le localStorage : le serveur peut le lire (pour ne charger la mesure d'audience qu'avec
 * l'accord) et le navigateur le supprime de lui-même au bout de la durée annoncée dans la politique.
 * Portée navigateur, pas par compte : le consentement vaut aussi avant la connexion.
 */
import { createCookieStore } from "@casier/core/store";

import { CONSENT_COOKIE, CONSENT_MAX_AGE_DAYS, type Consent, parseConsent } from "../domain/legal";

/** Choix enregistré (`null` : aucun choix, expiré, ou fait pour une ancienne version de la politique). */
export const consentStore = createCookieStore<Consent | null>({
  key: CONSENT_COOKIE,
  initial: null,
  maxAgeDays: CONSENT_MAX_AGE_DAYS,
  parse: parseConsent,
});
