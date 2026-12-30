"use client";

import { useMemo } from "react";

import { useProfile } from "@casier/account/lib/profile-store";

import { canSeePrivate } from "../domain/private-folder";
import { searchEntries, searchSuggestions } from "../domain/search";
import { useItems } from "./use-items";

/**
 * Fichiers proposés par la recherche (formats du dépôt, hors corbeille, espace privé pour l'adhérent seulement) et
 * recherches suggérées d'après ces fichiers. Rien n'est chargé tant que `enabled` est faux.
 */
export function useSearchEntries(enabled: boolean) {
  const { items, map, isLoading, isError } = useItems({ enabled });
  const { profile } = useProfile();
  const seePrivate = canSeePrivate(profile.role);
  const entries = useMemo(() => searchEntries(items, map, seePrivate), [items, map, seePrivate]);
  const suggestions = useMemo(() => searchSuggestions(entries), [entries]);
  return { entries, suggestions, isLoading, isError };
}
