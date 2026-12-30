"use client";

import Link from "next/link";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";
import { useWidgetSize, widgetVariant } from "@casier/ui/widgets/widget-size";

import { usePublishedNews } from "../../application/use-news";
import { NewsCard } from "../news-card";
// Déclare l'espace de noms du paquet à l'application, qui affiche ce bloc sur l'accueil.
import type {} from "../../i18n/messages";

/** Nombre d'actualités affichées sur l'accueil ; les autres sont sur la page « Actualités ». */
const HOME_NEWS_COUNT = 6;

const GRID_CLASS = {
  one: "grid-cols-1",
  two: "grid-cols-2",
  three: "grid-cols-3",
} as const;

/** Bloc de l'accueil « Actualités de votre cabinet » : les dernières publiées. */
export function NewsWidget() {
  const { t } = useTranslation("actualites");
  const news = usePublishedNews();
  const variant = widgetVariant(
    useWidgetSize(),
    {
      three: { minShare: 0.75, minWidth: 640 },
      two: { minShare: 0.5, minWidth: 420 },
    },
    "one",
  );
  return (
    <section aria-labelledby="news-title" className="grid content-start gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="news-title" className="text-xl font-bold tracking-tight">
          {t("widgets.news.title")}
        </h2>
        <Link href="/actualites" className="text-primary text-sm font-medium hover:underline">
          {t("widgets.news.seeAll")}
        </Link>
      </div>
      <div className={cn("grid gap-4", GRID_CLASS[variant])}>
        {news.slice(0, HOME_NEWS_COUNT).map((n) => (
          <NewsCard key={n.id} news={n} />
        ))}
      </div>
    </section>
  );
}
