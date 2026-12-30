import { redirect } from "next/navigation";

/**
 * Adresse inconnue : pas de page 404, retour direct à l'accueil (qui renvoie lui-même vers la connexion sans
 * session). `redirect` remplace l'adresse fautive dans l'historique : « Précédent » ne la rouvre pas.
 */
export default function NotFound() {
  redirect("/");
}
