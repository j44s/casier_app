"use client";

import { useActiveSection } from "@casier/ui/hooks/use-active-section";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { SECTIONS, type SectionId } from "../domain/sales-document";
import type {} from "../i18n/messages";
import { SectionCheck } from "./editor-parts";

/** Sommaire collé à droite : une coche par section, clic = défilement doux jusqu'à elle. */
export function Outline({ complete }: { complete: Record<SectionId, boolean> }) {
  const { t } = useTranslation(["facturier"]);
  const { active, goTo } = useActiveSection(SECTIONS);
  const done = SECTIONS.filter((s) => complete[s]).length;

  return (
    <nav aria-label={t("editor.outline")} className="sticky top-24 grid gap-3">
      <div className="grid gap-1.5">
        <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">{t("editor.outline")}</p>
        <div className="bg-muted h-1 overflow-hidden rounded-full" aria-hidden>
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-500 ease-out"
            style={{ width: `${(done / SECTIONS.length) * 100}%` }}
          />
        </div>
      </div>
      <ul className="grid gap-0.5">
        {SECTIONS.map((id) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => goTo(id)}
              aria-current={active === id ? "location" : undefined}
              className={cn(
                "hover:bg-muted/60 flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                { "text-foreground font-medium": active === id, "text-muted-foreground": active !== id },
              )}
            >
              <SectionCheck complete={complete[id]} />
              {t(`outline.${id}`)}
              <span className="sr-only"> ({complete[id] ? t("editor.complete") : t("editor.toComplete")})</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
