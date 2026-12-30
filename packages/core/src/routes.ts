import { hasHome, hasUserSpace, type Role } from "./roles";
import { hasPermission, serviceById, type ServiceId } from "./services";

/**
 * Accès aux écrans par leur adresse : une seule table, lue par le serveur (`app/src/proxy.ts`, avant tout
 * affichage) et par le navigateur (barre latérale, coquille de l'application).
 *
 * - `space` : espace de l'écran ; l'espace utilisateur est fermé aux rôles sans `hasUserSpace` (invité) ;
 * - `service` : service requis (son action principale) ; un service `staffOnly` réserve l'écran au cabinet ;
 * - `public` : ouvert à tous les rôles, même sans l'espace de l'écran (information légale, ouverte à l'invité).
 *
 * L'accueil (`/`) est en plus fermé aux rôles sans `hasHome` (invité) : voir `landingPath`.
 *
 * Tout nouvel écran de `app/src/app/(app)` doit avoir sa ligne ici : sans elle, `canOpenRoute` le refuse
 * à tous (la barre latérale le masque) et le serveur ne le protège pas.
 */
const ROUTES: readonly {
  href: string;
  space: "entreprise" | "utilisateur";
  service?: ServiceId;
  public?: boolean;
}[] = [
  { href: "/", space: "entreprise" },
  { href: "/documents", space: "entreprise", service: "documents" },
  { href: "/emails", space: "entreprise", service: "email" },
  { href: "/messagerie", space: "entreprise", service: "messagerie" },
  { href: "/actualites", space: "entreprise", service: "actualites" },
  { href: "/tableau-de-bord", space: "entreprise", service: "tableau-de-bord" },
  { href: "/demarches", space: "entreprise", service: "demarches" },
  { href: "/parametres-entreprise", space: "entreprise", service: "parametres-entreprise" },
  { href: "/banque", space: "entreprise", service: "banque" },
  { href: "/ventes", space: "entreprise", service: "ventes" },
  { href: "/articles", space: "entreprise", service: "articles" },
  { href: "/achats", space: "entreprise", service: "achats" },
  { href: "/journal-caisse/parametres", space: "entreprise", service: "journal-caisse-parametres" },
  { href: "/journal-caisse/saisie", space: "entreprise", service: "journal-caisse-saisie" },
  { href: "/journal-caisse", space: "entreprise", service: "journal-caisse" },
  { href: "/profil", space: "utilisateur" },
  { href: "/notifications", space: "utilisateur" },
  { href: "/reglages-accueil", space: "utilisateur" },
  { href: "/reglages-emails", space: "utilisateur", service: "email" },
  { href: "/reglages-messagerie", space: "utilisateur" },
  { href: "/trousseau", space: "utilisateur", service: "trousseau" },
  { href: "/assistance", space: "utilisateur", service: "assistance" },
  { href: "/gestion-actualites", space: "utilisateur", service: "gestion-actualites" },
  { href: "/administration", space: "utilisateur", service: "administration" },
  { href: "/suivi-ouvertures", space: "utilisateur", service: "suivi-ouvertures" },
  { href: "/donnees-personnelles", space: "utilisateur" },
  { href: "/etat-systeme", space: "utilisateur" },
  { href: "/informations-legales", space: "utilisateur", public: true },
];

/** L'adresse correspond-elle à cet écran ? (`/documents` couvre `/documents/…`, mais pas `/documentsX`.) */
const matchesRoute = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/** Règle de l'écran affiché à cette adresse, ou `undefined` pour une adresse inconnue. */
export const routeRule = (pathname: string) => ROUTES.find((r) => matchesRoute(pathname, r.href));

/** Écran réservé aux collaborateurs du cabinet (son service est `staffOnly`). */
export const isStaffRoute = (href: string) => {
  const service = routeRule(href)?.service;
  return Boolean(service && serviceById(service).staffOnly);
};

/**
 * Ce rôle peut-il ouvrir cette adresse ?
 * `can` : droits effectifs de la personne (navigateur, avec les droits personnalisés de l'administration) ; sans
 * `can`, les droits par défaut du rôle (serveur), qui sont un plafond : on ne peut que les réduire.
 * Adresse inconnue : refusée (la page 404 renvoie de toute façon à l'accueil).
 */
export function canOpenRoute(pathname: string, role: Role, can?: (service: ServiceId) => boolean): boolean {
  const rule = routeRule(pathname);
  if (!rule) return false;
  if (rule.space === "utilisateur" && !rule.public && !hasUserSpace(role)) return false;
  if (rule.href === "/" && !hasHome(role)) return false;
  if (!rule.service) return true;
  return can ? can(rule.service) : hasPermission(role, null, rule.service);
}

/** Pages d'arrivée possibles, par ordre de préférence ; la dernière est ouverte à tous. */
const LANDINGS = ["/", "/documents", "/informations-legales"] as const;

/**
 * Page d'arrivée de ce rôle (après connexion, accès refusé, adresse inconnue) : l'accueil, ou à défaut le premier
 * écran qu'il peut ouvrir (invité : les fichiers). `can` comme pour `canOpenRoute`.
 */
export const landingPath = (role: Role, can?: (service: ServiceId) => boolean): string =>
  LANDINGS.find((href) => canOpenRoute(href, role, can)) ?? "/informations-legales";

/** Paramètre ajouté à la page d'arrivée après une redirection pour accès refusé (le navigateur affiche un message). */
export const ACCESS_DENIED_PARAM = "acces";
