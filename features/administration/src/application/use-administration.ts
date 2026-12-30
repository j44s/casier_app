import { useState } from "react";

import { ADMIN_COMPANIES, COLLABORATORS, CONTACTS } from "../infrastructure/demo-data";

/**
 * Entreprises, utilisateurs et contacts du cabinet.
 * Maquette : les modifications restent en mémoire le temps de la visite (les droits d'accès, eux, sont enregistrés
 * par @casier/account).
 */
export function useAdministration() {
  const [companies, setCompanies] = useState(ADMIN_COMPANIES);
  const [collaborators, setCollaborators] = useState(COLLABORATORS);
  const [contacts, setContacts] = useState(CONTACTS);
  return { companies, setCompanies, collaborators, setCollaborators, contacts, setContacts };
}
