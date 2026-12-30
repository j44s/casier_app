"use client";

import { useMemo } from "react";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { useStore } from "@casier/ui/hooks/use-store";

import { type Article, type ArticleDraft, fromDraft } from "../domain/article";
import { articlesOf } from "../infrastructure/articles-repository";

/** Base article de l'entreprise ouverte, et les actions dessus. */
export function useArticles() {
  const company = useCurrentCompany();
  const store = articlesOf(company.id);
  const articles = useStore(store);

  return useMemo(
    () => ({
      articles,
      /** Ajoute l'article et le renvoie (le facturier en fait aussitôt une ligne). */
      add: (draft: ArticleDraft): Article => {
        const article = { id: crypto.randomUUID(), ...fromDraft(draft) };
        store.set((list) => [...list, article]);
        return article;
      },
      update: (id: string, draft: ArticleDraft) =>
        store.set((list) => list.map((a) => (a.id === id ? { id, ...fromDraft(draft) } : a))),
      setActive: (id: string, active: boolean) =>
        store.set((list) => list.map((a) => (a.id === id ? { ...a, active } : a))),
      remove: (id: string) => store.set((list) => list.filter((a) => a.id !== id)),
      /** Remet un article supprimé (bouton « Annuler » du message). */
      restore: (article: Article) =>
        store.set((list) => (list.some((a) => a.id === article.id) ? list : [...list, article])),
    }),
    [articles, store],
  );
}
