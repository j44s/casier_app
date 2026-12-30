"use client";

import { useCallback, useEffect, useMemo } from "react";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { useCompanySettings } from "@casier/parametres-entreprise/application/use-company-settings";
import { useStore } from "@casier/ui/hooks/use-store";

import { type Emitter, emitterFrom, type SalesDocument, type SalesKind } from "../domain/sales-document";
import { workingCopyOf } from "../infrastructure/working-copies-repository";

/**
 * Copie de travail d'un document de vente, enregistrée automatiquement dans le navigateur.
 *
 * - `sourceId` : brouillon rouvert (sa copie de travail est à part) ; `null` pour un nouveau document.
 * - `create(emitter)` : document de départ, appelé une fois la fiche de l'entreprise chargée (émetteur), si aucune
 *   copie de travail n'existe encore.
 * - `doc` vaut `null` côté serveur et pendant ce premier chargement.
 */
export function useWorkingCopy<C>(
  kind: SalesKind,
  sourceId: string | null,
  create: (emitter: Emitter) => SalesDocument<C>,
) {
  const company = useCurrentCompany();
  const { settings } = useCompanySettings(company.id);
  const store = workingCopyOf(`${company.id}.${kind}.${sourceId ?? "nouveau"}`);
  const doc = useStore(store) as SalesDocument<C> | null;

  useEffect(() => {
    // Lu dans l'effet (après l'hydratation) : la valeur enregistrée, pas celle du rendu serveur. `create` n'est pas
    // une dépendance : seule compte la première initialisation.
    if (settings && store.get() === null) store.set(() => create(emitterFrom(settings.info)));
  }, [settings, store]);

  return useMemo(
    () => ({
      doc,
      /** Fiche de l'entreprise, pour « Reprendre la fiche » de l'émetteur. */
      companyEmitter: settings ? emitterFrom(settings.info) : null,
      update: (fn: (d: SalesDocument<C>) => SalesDocument<C>) => store.set((d) => (d ? fn(d as SalesDocument<C>) : d)),
      /** Abandonne la copie de travail (après enregistrement, ou « Recommencer »). */
      discard: () => store.set(() => null),
    }),
    [doc, settings, store],
  );
}

/** Enregistre le logo sur la fiche de l'entreprise (« » : le retire), pour les prochains documents. */
export function useSaveCompanyLogo() {
  const company = useCurrentCompany();
  const { update } = useCompanySettings(company.id);
  return useCallback((logo: string) => update((s) => ({ ...s, info: { ...s.info, logo } })), [update]);
}
