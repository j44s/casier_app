import { useState } from "react";

import { COLLECTIONS, DOSSIERS, INVITATIONS } from "../infrastructure/demo-data";

/**
 * Dossiers, collectes d'adhésion et invitations du cabinet.
 * Maquette : les modifications restent en mémoire le temps de la visite.
 */
export function useOpenings() {
  const [dossiers, setDossiers] = useState(DOSSIERS);
  const [collections, setCollections] = useState(COLLECTIONS);
  const [invitations, setInvitations] = useState(INVITATIONS);
  return { dossiers, setDossiers, collections, setCollections, invitations, setInvitations };
}
