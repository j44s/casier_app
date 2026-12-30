/*
 * Persistance des actualités (maquette) : la liste modifiée par les collaborateurs est enregistrée dans le
 * navigateur. Seul fichier à remplacer pour brancher une vraie API (voir README, « Migration »).
 */
import { createLocalStore } from "@casier/core/store";

import { type NewsItem, sortNews } from "../domain/news";
import { DEFAULT_NEWS } from "./demo-data";

/** Actualités du cabinet, triées (plus récentes d'abord). Rien d'enregistré : actualités de démonstration. */
export const newsStore = createLocalStore<NewsItem[]>({
  key: "casier.news",
  initial: DEFAULT_NEWS,
  parse: (stored) => sortNews(stored as NewsItem[]),
});
