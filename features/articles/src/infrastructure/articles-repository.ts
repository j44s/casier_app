/*
 * Persistance (maquette) : la base article de chaque entreprise dans le navigateur. Seul fichier à remplacer pour
 * brancher une vraie API (voir README, « Migration »).
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

import type { Article } from "../domain/article";
import { demoArticles } from "./demo-data";

export const articlesOf = storeFamily((companyId: string) =>
  createLocalStore<Article[]>({
    key: `casier.articles.v1.${companyId}`,
    initial: [],
    seed: demoArticles,
    parse: (stored) => (Array.isArray(stored) ? (stored as Article[]) : []),
  }),
);
