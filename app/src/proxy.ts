import { type NextRequest, NextResponse } from "next/server";

import { activeRole, DEMO_ACCOUNTS } from "@casier/core/demo-accounts";
import { ACCESS_DENIED_PARAM, canOpenRoute, landingPath, routeRule } from "@casier/core/routes";
import { COMPANY_COOKIE, SESSION_COOKIE } from "@casier/core/session";

/**
 * Contrôle d'accès, côté serveur, avant tout affichage :
 * - sans session (déconnecté, session expirée, adresse ouverte dans un nouveau navigateur) : un écran renvoie à la
 *   connexion, l'API répond 401. Aucun compte « par défaut » n'est utilisé à la place de la session ;
 * - une adresse que le rôle du compte ne peut pas ouvrir (invité dans l'espace utilisateur, adhérent dans
 *   l'administration…) renvoie à l'accueil, qui affiche « Accès non autorisé ». Règles : `@casier/core/routes`.
 *
 * Maquette : le compte vient du cookie de session de démonstration (ni signé ni vérifié), et seuls les droits par
 * défaut du rôle sont connus ici ; les droits retirés à une personne (Administration) sont appliqués par le
 * navigateur (`AppShell`). Avec une vraie authentification, lire ici la session vérifiée et ses permissions.
 */
/** Routes /api ouvertes sans session (écran de connexion). */
const PUBLIC_API = ["/api/login-options"];

export function proxy(request: NextRequest) {
  const id = request.cookies.get(SESSION_COOKIE)?.value;
  const account = DEMO_ACCOUNTS.find((a) => a.id === id);
  const { pathname } = request.nextUrl;
  // API publiques : appelées par l'écran de connexion, avant toute session.
  if (PUBLIC_API.includes(pathname)) return NextResponse.next();
  if (!account) {
    if (pathname.startsWith("/api/"))
      return NextResponse.json({ error: "Session requise", code: "sessionRequired" }, { status: 401 });
    return NextResponse.redirect(new URL("/login", request.url));
  }
  // API (droits vérifiés par chaque route) et adresse inconnue (la page 404 renvoie elle-même à l'accueil).
  // Rôle actif : celui de la personne dans l'entreprise sélectionnée (cookie d'entreprise).
  const role = activeRole(account, request.cookies.get(COMPANY_COOKIE)?.value);
  if (pathname.startsWith("/api/") || !routeRule(pathname) || canOpenRoute(pathname, role)) return NextResponse.next();
  // Écran refusé : page d'arrivée du rôle, avec un message ; l'accueil refusé (invité) y mène sans message.
  const landing = new URL(landingPath(role), request.url);
  if (pathname !== "/") landing.searchParams.set(ACCESS_DENIED_PARAM, "refuse");
  return NextResponse.redirect(landing);
}

export const config = {
  // Écrans (sauf la connexion et les fichiers statiques) et toute l'API (session requise ; ses droits restent
  // vérifiés par chaque route).
  matcher: ["/((?!api/|login|_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)", "/api/:path*"],
};
