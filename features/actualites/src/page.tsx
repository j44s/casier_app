"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { addDays, today } from "@casier/core/dates";

import { NewsCard } from "./ui/news-card";
import { PageStack } from "@casier/ui/components/page-stack";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { usePublishedNews } from "./application/use-news";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

/** Nombre d'actualités chargées à la fois. */
const PAGE_SIZE = 20;

const daysAgo = (n: number) => addDays(today(), -n);
const year = new Date().getFullYear();

/**
 * Raccourcis de période : ils remplissent les champs « Du » et « Au ». Libellé traduit (`presets.<id>`), ou l'année
 * elle-même pour l'année en cours et la précédente.
 */
const PRESETS: { id: string; label: "all" | "30d" | "3m" | number; from: string; to: string }[] = [
  { id: "all", label: "all", from: "", to: "" },
  { id: "30d", label: "30d", from: daysAgo(30), to: "" },
  { id: "3m", label: "3m", from: daysAgo(91), to: "" },
  { id: "year", label: year, from: `${year}-01-01`, to: `${year}-12-31` },
  { id: "prev", label: year - 1, from: `${year - 1}-01-01`, to: `${year - 1}-12-31` },
];

export default function NewsPage() {
  const { t } = useTranslation("actualites");
  const news = usePublishedNews();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);

  const setRange = (f: string, until: string) => {
    setFrom(f);
    setTo(until);
    setVisible(PAGE_SIZE); // nouveau filtre : on repart des 20 premières
  };

  const invalid = Boolean(from && to && from > to);
  const filtered = useMemo(
    () => (invalid ? [] : news.filter((n) => (!from || n.date >= from) && (!to || n.date <= to))),
    [news, from, to, invalid],
  );
  const shown = filtered.slice(0, visible);
  const activePreset = PRESETS.find((p) => p.from === from && p.to === to)?.id;

  return (
    <PageStack>
      <div className="grid page-container gap-6 pt-2">
        {/* barre collante (largeur du conteneur de page) : retour et nombre d'actualités, puis les filtres par date de création */}
        <div className="bg-background/90 sticky top-14 z-[5] grid page-container gap-3 border-b py-3 backdrop-blur">
          <h1 className="sr-only">{t("page.title")}</h1>
          <div className="flex items-center justify-between gap-4">
            <Button variant="outline" nativeButton={false} render={<Link href="/" />} className="h-9 font-medium">
              <ArrowLeft /> {t("page.backHome")}
            </Button>
            <p className="text-muted-foreground text-sm" aria-live="polite">
              {t(from || to ? "page.countInPeriod" : "page.count", { count: filtered.length })}
            </p>
          </div>
          <section aria-label={t("page.filterLabel")} className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={activePreset === p.id}
                  onClick={() => setRange(p.from, p.to)}
                  className={cn("h-8 rounded-full border px-3 text-sm transition-colors", {
                    "border-primary bg-primary/10 font-medium": activePreset === p.id,
                    "text-muted-foreground hover:bg-muted": activePreset !== p.id,
                  })}
                >
                  {typeof p.label === "number" ? p.label : t(`presets.${p.label}`)}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="date"
                aria-label={t("page.from")}
                value={from}
                max={to || undefined}
                onChange={(e) => setRange(e.target.value, to)}
                className="h-8 w-40"
              />
              <span className="text-muted-foreground" aria-hidden="true">
                –
              </span>
              <Input
                type="date"
                aria-label={t("page.to")}
                value={to}
                min={from || undefined}
                onChange={(e) => setRange(from, e.target.value)}
                aria-invalid={invalid}
                className="h-8 w-40"
              />
            </div>
          </section>
        </div>
        {invalid && <p className="text-destructive -mt-2 text-sm">{t("page.invalidPeriod")}</p>}

        {shown.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {shown.map((n) => (
              <NewsCard key={n.id} news={n} />
            ))}
          </div>
        ) : (
          !invalid && (
            <div className="text-muted-foreground rounded-xl border border-dashed px-6 py-14 text-center">
              <p className="text-foreground font-semibold">{t("page.emptyTitle")}</p>
              <Button variant="link" onClick={() => setRange("", "")}>
                {t("page.showAll")}
              </Button>
            </div>
          )
        )}

        {filtered.length > shown.length && (
          <div className="grid justify-items-center gap-2 pb-4">
            <Button variant="outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              {t("page.loadMore")}
            </Button>
            <p className="text-muted-foreground text-xs">
              {t("page.loaded", { shown: shown.length, total: filtered.length })}
            </p>
          </div>
        )}
      </div>
    </PageStack>
  );
}
