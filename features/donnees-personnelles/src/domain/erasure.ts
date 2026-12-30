/*
 * Droit à l'oubli : la demande d'effacement est enregistrée avec sa date ; le cabinet a 30 jours pour la traiter
 * (RGPD, art. 12 et 17).
 */
export const ERASURE_DELAY_DAYS = 30;

export type ErasureRequest = { requestedAt: string; reason: string };

/** Date limite de traitement d'une demande. */
export const erasureDeadline = (request: ErasureRequest) =>
  new Date(new Date(request.requestedAt).getTime() + ERASURE_DELAY_DAYS * 86_400_000);
