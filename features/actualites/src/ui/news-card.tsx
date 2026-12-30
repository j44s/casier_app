"use client";

import { ArrowRight, Megaphone, Newspaper } from "lucide-react";
import { useState } from "react";

import { formatNewsDate, type NewsItem } from "../domain/news";
import type {} from "../i18n/messages";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

/** Carte d'actualité du cabinet : illustration datée, titre, résumé, lien « Lire le détail ». */
export function NewsCard({ news }: { news: NewsItem }) {
  const { t } = useTranslation("actualites");
  const locale = useLocale();
  return (
    <article className="bg-card flex flex-col overflow-hidden rounded-xl border">
      <NewsIllustration hue={news.hue} imageUrl={news.imageUrl} date={formatNewsDate(news.date, locale)} />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="line-clamp-2 font-semibold">{news.title}</h3>
        <p className="text-muted-foreground line-clamp-3 text-sm">{news.excerpt}</p>
        <a
          href={news.url || "#"}
          {...(news.url ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="text-primary mt-auto flex items-center gap-1.5 pt-3 text-sm font-medium hover:underline"
        >
          {t("card.readMore")} <ArrowRight className="size-4" />
        </a>
      </div>
    </article>
  );
}

/** Image de l'actualité si elle charge, sinon illustration dessinée en CSS teintée selon l'actualité. */
export function NewsIllustration({
  hue,
  imageUrl,
  date,
  compact,
  className,
}: {
  hue: number;
  imageUrl?: string;
  date?: string;
  /** Vignette (liste, formulaire) : pictogrammes plus petits. */
  compact?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const showImage = Boolean(imageUrl) && failed !== imageUrl;
  return (
    <div
      className={cn("relative grid aspect-[16/9] place-items-center overflow-hidden", className)}
      style={{ background: `linear-gradient(135deg, oklch(0.95 0.04 ${hue}), oklch(0.86 0.08 ${hue}))` }}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL saisie librement : pas de domaine connu pour next/image
        <img
          src={imageUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
          onError={() => setFailed(imageUrl ?? null)}
        />
      ) : compact ? (
        <Newspaper className="size-1/2" strokeWidth={1.5} style={{ color: `oklch(0.45 0.09 ${hue})` }} aria-hidden />
      ) : (
        <>
          <div
            className="absolute -right-6 -bottom-10 size-40 rounded-full opacity-40"
            style={{ background: `oklch(0.78 0.1 ${hue})` }}
            aria-hidden="true"
          />
          <div
            className="relative flex items-center gap-3"
            style={{ color: `oklch(0.4 0.09 ${hue})` }}
            aria-hidden="true"
          >
            <Newspaper className="size-16" strokeWidth={1.5} />
            <Megaphone className="size-10 -rotate-12" strokeWidth={1.5} />
          </div>
        </>
      )}
      {date && (
        <time className="absolute top-3 right-3 rounded-md bg-black/80 px-2 py-1 text-xs font-medium text-white">
          {date}
        </time>
      )}
    </div>
  );
}
