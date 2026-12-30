import { useMemo } from "react";

import { today } from "@casier/core/dates";
import { useStore } from "@casier/ui/hooks/use-store";

import { isNewsVisible, type NewsItem, removeNews, upsertNews } from "../domain/news";
import { newsStore } from "../infrastructure/news-repository";

const actions = {
  /** Crée ou met à jour une actualité. */
  save: (item: NewsItem) => newsStore.set((list) => upsertNews(list, item)),
  remove: (id: string) => newsStore.set((list) => removeNews(list, id)),
  /** Revient aux actualités de démonstration. */
  reset: () => newsStore.reset(),
};

/** Actualités du cabinet (triées, plus récentes d'abord) et fonctions pour les modifier. */
export function useNews() {
  const news = useStore(newsStore);
  return { news, ...actions };
}

/** Actualités visibles par les clients (publiées et dont la date est atteinte), plus récentes d'abord. */
export function usePublishedNews() {
  const news = useStore(newsStore);
  return useMemo(() => {
    const day = today();
    return news.filter((n) => isNewsVisible(n, day));
  }, [news]);
}
