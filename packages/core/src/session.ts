/**
 * Cookie de session de démonstration : l'id du compte connecté (voir demo-accounts.ts).
 * Écrit par le navigateur à la connexion, lu par le serveur pour appliquer les droits (dossier privé).
 * Maquette : il n'est ni signé ni vérifié, n'importe qui peut le modifier.
 */
export const SESSION_COOKIE = "casier-session";
/** Événement émis dans la page quand le compte connecté change (pour recharger les données). */
export const SESSION_EVENT = "casier:session";
/**
 * Cookie de l'entreprise sélectionnée (id de COMPANIES) : le serveur en déduit le rôle actif de la personne
 * (`activeRole` de demo-accounts.ts), comme le navigateur. Maquette : ni signé ni vérifié.
 */
export const COMPANY_COOKIE = "casier-company";
