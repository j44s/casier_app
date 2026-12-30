import { createLocalStore } from "@casier/core/store";

import { DEFAULT_FINDER_VIEW, type FinderView, isFinderView } from "../domain/finder";

/**
 * Vue choisie dans l'explorateur (icônes ou colonnes), pour ce navigateur.
 * Enregistrée en texte brut (`icons`, `columns`) et non en JSON : les préférences déjà enregistrées restent lisibles.
 */
export const finderViewStore = createLocalStore<FinderView>({
  key: "casier.finder.view",
  initial: DEFAULT_FINDER_VIEW,
  codec: { encode: (view) => view, decode: (raw) => (isFinderView(raw) ? raw : DEFAULT_FINDER_VIEW) },
});
