"use client";

import { ChevronRight } from "lucide-react";

import { intlLocale } from "@casier/core/i18n";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { useReleases } from "../../application/use-releases";
// Déclare l'espace de noms du paquet à l'application, qui affiche ce bloc sur l'accueil.
import type {} from "../../i18n/messages";

/** Bloc de l'accueil « Nouveautés » : dernières notes de version de l'application. */
export function ReleasesWidget() {
  const { t } = useTranslation("nouveautes");
  const locale = useLocale();
  const releases = useReleases();
  return (
    <section aria-labelledby="releases-title" className="bg-card h-full overflow-hidden rounded-xl border">
      <h2 id="releases-title" className="px-5 pt-5 pb-2 text-xl font-bold tracking-tight">
        {t("widgets.releases.title")}
      </h2>
      <ul className="divide-y">
        {releases.map((r) => (
          <li key={r.title}>
            <a
              href={r.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group hover:bg-muted/50 focus-visible:ring-ring grid gap-2 px-5 py-4 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="bg-secondary text-secondary-foreground truncate rounded-md px-2 py-0.5 text-xs font-medium">
                  {r.tag}
                </span>
                <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                  {new Date(r.date).toLocaleDateString(intlLocale(locale))}
                </span>
              </div>
              <p className="flex items-center justify-between gap-3 text-sm font-semibold">
                <span className="group-hover:underline">{r.title}</span>
                <ChevronRight
                  className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
