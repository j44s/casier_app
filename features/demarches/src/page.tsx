"use client";

import { ExternalLink, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Card } from "@casier/ui/components/card";
import { Initials } from "@casier/ui/components/initials";
import { Input } from "@casier/ui/components/input";
import { PageStack } from "@casier/ui/components/page-stack";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { type Portal, type PortalGroup, searchPortals } from "./domain/portals";

/** Démarches en ligne : portails administratifs par thème, avec recherche dans les démarches courantes. */
export default function DemarchesPage() {
  const { t } = useTranslation(["demarches", "common"]);
  const [query, setQuery] = useState("");
  const groups = useMemo(
    () =>
      searchPortals(query, (g: PortalGroup, p: Portal) => [
        t(`groups.${g.id}`),
        t(`portals.${p.id}.name`),
        t(`portals.${p.id}.description`),
        ...p.tasks.map((task) => t(`tasks.${task}`)),
      ]),
    [query, t],
  );

  return (
    <PageStack>
      <div className="grid page-container gap-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold">{t("page.title")}</h1>
            <p className="text-muted-foreground text-sm">{t("page.description")}</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("page.searchPlaceholder")}
              aria-label={t("page.searchLabel")}
              className="pl-8"
            />
          </div>
        </div>

        {groups.length === 0 && (
          <p className="text-muted-foreground rounded-xl border border-dashed p-10 text-center text-sm">
            {t("page.empty", { query })}
          </p>
        )}

        {groups.map((g) => (
          <section key={g.id} className="grid gap-3" aria-labelledby={`demarches-${g.id}`}>
            <h2 id={`demarches-${g.id}`} className="text-muted-foreground text-sm font-medium">
              {t(`groups.${g.id}`)}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {g.portals.map((p) => (
                <Card key={p.id} className="hover:border-foreground/20 relative gap-3 px-5 py-4 transition-colors">
                  <div className="flex items-start gap-3">
                    <Initials name={t(`portals.${p.id}.name`)} className="size-10 rounded-lg text-sm ring-0" />
                    <div className="grid min-w-0 flex-1 gap-0.5">
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 font-medium after:absolute after:inset-0 hover:underline"
                      >
                        <span className="truncate">{t(`portals.${p.id}.name`)}</span>
                        <ExternalLink className="text-muted-foreground size-3.5 shrink-0" />
                      </a>
                      <p className="text-muted-foreground text-sm">{t(`portals.${p.id}.description`)}</p>
                    </div>
                  </div>
                  <ul className="flex flex-wrap gap-1.5">
                    {p.tasks.map((task) => (
                      <li key={task} className="bg-muted rounded-full px-2.5 py-0.5 text-xs">
                        {t(`tasks.${task}`)}
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PageStack>
  );
}
