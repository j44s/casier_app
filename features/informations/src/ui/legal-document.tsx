"use client";

import { Printer } from "lucide-react";
import type * as React from "react";

import { Button } from "@casier/ui/components/button";
import { useActiveSection } from "@casier/ui/hooks/use-active-section";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { LEGAL_DOCUMENTS, type LegalDocumentId, sectionAnchor } from "../domain/legal";

/** Date AAAA-MM-JJ en toutes lettres, dans la langue de l'interface. */
export const longDate = (day: string, locale: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(locale, { dateStyle: "long" });

const NO_SECTIONS: string[] = [];

/** Version et date de mise à jour d'un document, avec le bouton d'impression. */
export function DocumentHeader({ version, updatedAt }: { version?: string; updatedAt: string }) {
  const { t } = useTranslation(["informations", "common"]);
  const locale = useLocale();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-muted-foreground text-sm">
        {version
          ? t("document.versionUpdatedAt", { version, date: longDate(updatedAt, locale) })
          : t("document.updatedAt", { date: longDate(updatedAt, locale) })}
      </p>
      <Button variant="outline" size="sm" className="print:hidden" onClick={() => window.print()}>
        <Printer /> {t("document.print")}
      </Button>
    </div>
  );
}

/**
 * Document légal rédigé dans l'application : en-tête (version, mise à jour, impression), sommaire collant à gauche
 * sur grand écran, puis les sections. `children` s'affiche après les sections (réglage, lien vers un autre écran).
 */
export function LegalDocumentView({
  id,
  visible,
  children,
}: {
  id: LegalDocumentId;
  /** Onglet affiché : seul son sommaire suit le défilement (recalculé quand il s'affiche). */
  visible: boolean;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation(["informations", "common"]);
  const doc = LEGAL_DOCUMENTS[id];
  const anchors = doc.sections.map((s) => sectionAnchor(id, s.id));
  const { active, goTo } = useActiveSection(visible ? anchors : NO_SECTIONS);
  // Clés construites à partir de la structure du domaine (`<document>.<section>.<bloc>`) : le type des clés
  // ne peut pas suivre ces combinaisons ; `npm run i18n` vérifie que fr et en ont les mêmes.
  const text = (key: string): string => t(key as never);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
      <nav aria-label={t("document.toc")} className="hidden lg:sticky lg:top-30 lg:grid lg:gap-0.5 print:hidden">
        {doc.sections.map((s) => {
          const anchor = sectionAnchor(id, s.id);
          const current = active === anchor;
          return (
            <a
              key={s.id}
              href={`#${anchor}`}
              aria-current={current ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                goTo(anchor);
              }}
              className={cn("relative rounded-md px-2.5 py-1.5 text-sm transition-colors", {
                "bg-primary/10 text-primary font-medium before:bg-primary before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full":
                  current,
                "text-muted-foreground hover:bg-muted hover:text-foreground": !current,
              })}
            >
              {text(`${id}.${s.id}.title`)}
            </a>
          );
        })}
      </nav>

      <article className="grid max-w-3xl min-w-0 gap-8">
        <DocumentHeader version={doc.version} updatedAt={doc.updatedAt} />
        {doc.sections.map((s) => (
          <section key={s.id} id={sectionAnchor(id, s.id)} className="grid scroll-mt-30 gap-3">
            <h2 className="text-lg font-semibold">{text(`${id}.${s.id}.title`)}</h2>
            {s.blocks.map((block, i) =>
              "p" in block ? (
                <p key={i} className="text-muted-foreground text-sm leading-relaxed">
                  {text(`${id}.${s.id}.${block.p}`)}
                </p>
              ) : (
                <ul key={i} className="text-muted-foreground grid list-disc gap-1.5 pl-5 text-sm leading-relaxed">
                  {block.list.map((item) => (
                    <li key={item}>{text(`${id}.${s.id}.${item}`)}</li>
                  ))}
                </ul>
              ),
            )}
          </section>
        ))}
        {children}
      </article>
    </div>
  );
}
