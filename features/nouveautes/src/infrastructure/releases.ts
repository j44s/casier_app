/*
 * Nouveautés de l'application affichées sur l'accueil (maquette : liste fixe). À remplacer par le flux des notes de
 * version quand il existera.
 */
import type { Release } from "../domain/release";

/** Page des notes de version ; à remplacer par l'URL propre à chaque nouveauté quand elle existe. */
const CHANGELOG_URL = "https://nexcer.readme.io/changelog";

export const RELEASES: Release[] = [
  { tag: "Gestion documentaire", date: "2026-12-09", title: "Modifier et déplacer un document", href: CHANGELOG_URL },
  { tag: "Achats - Mobile", date: "2026-11-19", title: "Page achat sur mobile", href: CHANGELOG_URL },
  {
    tag: "Gestion des factures",
    date: "2026-11-19",
    title: "Appliquer un escompte sur une facture fournisseur",
    href: CHANGELOG_URL,
  },
  {
    tag: "Gestion des factures",
    date: "2026-11-19",
    title: "Consulter les pièces jointes d’une facture électronique",
    href: CHANGELOG_URL,
  },
];
