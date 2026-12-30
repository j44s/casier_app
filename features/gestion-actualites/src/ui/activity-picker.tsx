"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@casier/ui/components/button";
import { Checkbox } from "@casier/ui/components/checkbox";
import { SearchField } from "@casier/ui/components/data-table";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import {
  activityKind,
  activityOf,
  divisionId,
  filterSections,
  isDivisionChecked,
  NAF_SECTIONS,
  type NafSection,
  sectionId,
  sectionState,
  toggleActivity,
} from "../domain/naf";

/** Libellés d'une activité dans la langue de l'interface : complet (« SECTION H - … ») et court (« NAF 52 »). */
export function useActivityLabels() {
  const { t } = useTranslation(["gestion-actualites", "common"]);
  return useMemo(
    () => ({
      label: (id: string) => {
        const a = activityOf(id);
        if (!a) return id;
        return a.kind === "section"
          ? t("activities.sectionFull", { code: a.code, label: a.label })
          : t("activities.division", { code: a.code, label: a.label });
      },
      short: (id: string) =>
        activityKind(id) === "section"
          ? t("activities.section", { code: id.slice(2) })
          : t("activities.divisionShort", { code: id.slice(2) }),
    }),
    [t],
  );
}

/* ---------- navigation par pages glissantes ---------- */

/**
 * Pages côte à côte dans un même panneau : la page `index` est affichée, les autres glissent
 * hors champ (de droite à gauche pour avancer). Les pages masquées sont inertes (ni focus ni clic).
 */
export function SlidePanels({ index, children }: { index: number; children: React.ReactNode[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // Focus sur le premier élément marqué de la page qui arrive (bouton retour, recherche…).
    const panel = ref.current?.children[index] as HTMLElement | undefined;
    panel?.querySelector<HTMLElement>("[data-panel-focus]")?.focus({ preventScroll: true });
  }, [index]);
  return (
    <div className="min-h-0 flex-1 overflow-hidden">
      <div
        ref={ref}
        className="flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {children.map((child, i) => (
          <div key={i} inert={i !== index} aria-hidden={i !== index} className="flex h-full w-full shrink-0 flex-col">
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}

/** En-tête d'une page secondaire : bouton retour + titre. */
function PanelHeader({ title, description, onBack }: { title: string; description?: string; onBack: () => void }) {
  const { t } = useTranslation(["gestion-actualites", "common"]);
  return (
    <div className="flex items-start gap-2 border-b px-4 py-4 pr-12">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("common:actions.back")}
        onClick={onBack}
        data-panel-focus
        className="mt-0.5"
      >
        <ChevronLeft />
      </Button>
      <div className="min-w-0">
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="text-muted-foreground text-sm">{description}</p>}
      </div>
    </div>
  );
}

/* ---------- page 2 : sections ---------- */

/** Liste des sections NAF (recherche, récapitulatif). Ouvrir une section fait glisser vers ses divisions. */
export function ActivitySectionsPanel({
  selection,
  onChange,
  onOpenSection,
  onBack,
  onSave,
}: {
  selection: string[];
  onChange: (selection: string[]) => void;
  onOpenSection: (code: string) => void;
  onBack: () => void;
  onSave: () => void;
}) {
  const { t } = useTranslation(["gestion-actualites", "common"]);
  const [codeQuery, setCodeQuery] = useState("");
  const [nameQuery, setNameQuery] = useState("");
  const searching = Boolean(codeQuery.trim() || nameQuery.trim());
  const sections = useMemo(() => filterSections(codeQuery, nameQuery), [codeQuery, nameQuery]);
  const toggle = (id: string) => onChange(toggleActivity(selection, id));

  return (
    <>
      <PanelHeader title={t("activities.add")} description={t("activities.description")} onBack={onBack} />
      <div className="grid gap-3 border-b px-6 py-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <SearchField
            value={codeQuery}
            onChange={setCodeQuery}
            placeholder={t("activities.searchCode")}
            className="sm:w-full"
          />
          <SearchField
            value={nameQuery}
            onChange={setNameQuery}
            placeholder={t("activities.searchName")}
            className="sm:w-full"
          />
        </div>
        <Summary selection={selection} onChange={onChange} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <p className="text-muted-foreground px-2 pb-2 text-xs font-semibold tracking-wide uppercase">
          {t("activities.sections")}
        </p>
        {sections.length ? (
          <ul className="grid gap-1">
            {sections.map((s) => {
              const state = sectionState(selection, s.code);
              const total = NAF_SECTIONS.find((x) => x.code === s.code)!.divisions;
              const count = total.filter((dv) => isDivisionChecked(selection, dv.code)).length;
              return (
                <li key={s.code}>
                  <div className="hover:bg-muted/60 flex items-center gap-3 rounded-lg px-2 py-1.5">
                    <Checkbox
                      checked={state === "all"}
                      indeterminate={state === "some"}
                      onCheckedChange={() => toggle(sectionId(s.code))}
                      aria-label={t("activities.sectionFull", { code: s.code, label: s.label })}
                      className="data-indeterminate:border-primary data-indeterminate:bg-primary/30"
                    />
                    <button
                      type="button"
                      onClick={() => onOpenSection(s.code)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left text-sm"
                    >
                      <span
                        className={cn("grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold", {
                          "bg-muted text-muted-foreground": state === "none",
                          "bg-primary text-primary-foreground": state !== "none",
                        })}
                      >
                        {s.code}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 font-medium">{s.label}</span>
                        <span className="text-muted-foreground text-xs">
                          {count
                            ? t("activities.divisionsSelected", { selected: count, count: total.length })
                            : t("activities.divisions", { count: total.length })}
                        </span>
                      </span>
                      <ChevronRight className="text-muted-foreground size-4 shrink-0" />
                    </button>
                  </div>
                  {/* En recherche : les divisions trouvées sont cochables directement. */}
                  {searching && (
                    <DivisionList divisions={s.divisions} selection={selection} onToggle={toggle} className="pl-12" />
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted-foreground p-6 text-center text-sm">{t("activities.noMatch")}</p>
        )}
      </div>

      <PanelFooter onCancel={onBack} onSave={onSave} />
    </>
  );
}

/* ---------- page 3 : divisions d'une section ---------- */

export function ActivityDivisionsPanel({
  code,
  selection,
  onChange,
  onBack,
  onSave,
}: {
  code: string;
  selection: string[];
  onChange: (selection: string[]) => void;
  onBack: () => void;
  onSave: () => void;
}) {
  const { t } = useTranslation(["gestion-actualites", "common"]);
  const section = NAF_SECTIONS.find((s) => s.code === code) ?? NAF_SECTIONS[0];
  const state = sectionState(selection, section.code);
  const toggle = (id: string) => onChange(toggleActivity(selection, id));
  return (
    <>
      <PanelHeader
        title={t("activities.section", { code: section.code })}
        description={section.label}
        onBack={onBack}
      />
      <div className="border-b px-6 py-4">
        <Summary selection={selection} onChange={onChange} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <label className="hover:bg-muted/60 flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-sm font-semibold">
          <Checkbox
            checked={state === "all"}
            indeterminate={state === "some"}
            onCheckedChange={() => toggle(sectionId(section.code))}
            className="data-indeterminate:border-primary data-indeterminate:bg-primary/30"
          />
          {t("activities.sectionFull", { code: section.code, label: section.label })}
        </label>
        <DivisionList
          divisions={section.divisions}
          selection={selection}
          onToggle={toggle}
          className="mt-1 border-t pt-1 pl-6"
        />
      </div>
      <PanelFooter onCancel={onBack} onSave={onSave} cancelLabel={t("activities.backToSections")} />
    </>
  );
}

/* ---------- éléments communs ---------- */

function DivisionList({
  divisions,
  selection,
  onToggle,
  className,
}: {
  divisions: NafSection["divisions"];
  selection: string[];
  onToggle: (id: string) => void;
  className?: string;
}) {
  return (
    <ul className={cn("grid", className)}>
      {divisions.map((dv) => (
        <li key={dv.code}>
          <label className="hover:bg-muted/60 flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 text-sm">
            <Checkbox
              checked={isDivisionChecked(selection, dv.code)}
              onCheckedChange={() => onToggle(divisionId(dv.code))}
              className="mt-0.5"
            />
            <span>
              <span className="font-medium tabular-nums">{dv.code}</span> - {dv.label}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

function Summary({ selection, onChange }: { selection: string[]; onChange: (selection: string[]) => void }) {
  const { t } = useTranslation(["gestion-actualites", "common"]);
  return (
    <div className="bg-muted/40 grid gap-2 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{t("activities.summary")}</p>
        {selection.length > 0 && (
          <Button variant="link" size="sm" className="h-auto p-0" onClick={() => onChange([])}>
            {t("activities.clearAll")}
          </Button>
        )}
      </div>
      {selection.length ? (
        <ul className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
          {selection.map((id) => (
            <li key={id} className="max-w-full">
              <ActivityChip id={id} onRemove={() => onChange(toggleActivity(selection, id))} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">{t("activities.noneSelected")}</p>
      )}
    </div>
  );
}

function PanelFooter({
  onCancel,
  onSave,
  cancelLabel,
}: {
  onCancel: () => void;
  onSave: () => void;
  cancelLabel?: string;
}) {
  const { t } = useTranslation(["gestion-actualites", "common"]);
  return (
    <div className="bg-background flex justify-end gap-2 border-t px-6 py-4">
      <Button type="button" variant="outline" onClick={onCancel}>
        {cancelLabel ?? t("common:actions.cancel")}
      </Button>
      <Button type="button" onClick={onSave}>
        {t("activities.saveSelection")}
      </Button>
    </div>
  );
}

/** Pastille d'une activité sélectionnée, avec croix de retrait. */
export function ActivityChip({ id, onRemove }: { id: string; onRemove?: () => void }) {
  const { t } = useTranslation(["gestion-actualites", "common"]);
  const label = useActivityLabels().label(id);
  return (
    <span className="bg-primary/10 text-primary inline-flex max-w-full items-center gap-1 rounded-full py-1 pr-1 pl-3 text-xs font-medium">
      <span className="truncate" title={label}>
        {label}
      </span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={t("activities.remove", { label })}
          className="hover:bg-primary/15 grid size-5 shrink-0 place-items-center rounded-full"
        >
          <X className="size-3" />
        </button>
      )}
    </span>
  );
}
