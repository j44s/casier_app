"use client";

import { Briefcase, CalendarDays, CalendarRange, Folder, type LucideIcon, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { Checkbox } from "@casier/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@casier/ui/components/dialog";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { intlLocale, type Locale } from "@casier/core/i18n";
import { useAddFolder } from "../application/use-items";
import {
  type FolderBase,
  FOLDER_BASE_INFO,
  FOLDER_BASES,
  FOLDER_TEMPLATES,
  type FolderTemplate,
  TIERS_BY_BASE,
} from "../domain/folder-types";
import { isDuplicateName } from "../domain/tree";
import type { DocSpace } from "../domain/private-folder";
import type { Item } from "../domain/item";
import { cn } from "@casier/ui/lib/utils";

import { FOLDER_BASE_ICONS, FolderGlyph } from "./file-icon";
import { useNameError } from "./name-dialog";
import { useDocumentLabels } from "./use-labels";

/* ---------- ce qui sera créé ---------- */

interface PlannedFolder {
  name: string;
  children?: PlannedFolder[];
}

/** Index des douze mois (0 = janvier). */
const MONTHS = Array.from({ length: 12 }, (_, i) => i);
const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
/** Noms des mois dans la langue du profil : long (« Janvier ») pour les dossiers, court (« Janv. ») pour les boutons. */
function monthNames(locale: Locale, month: "long" | "short") {
  const format = new Intl.DateTimeFormat(intlLocale(locale), { month });
  return MONTHS.map((i) => capitalize(format.format(new Date(2000, i, 1))));
}
/** Dossier d'un mois : « 01 - Janvier ». */
const monthFolder = (i: number, names: string[]) => `${String(i + 1).padStart(2, "0")} - ${names[i]}`;
const MAX_YEARS = 20;

type ProjectSubfolder = "specs" | "minutes" | "deliverables" | "invoices";
const PROJECT_SUBFOLDERS: { options: ProjectSubfolder[]; defaults: ProjectSubfolder[] } = {
  options: ["specs", "minutes", "deliverables", "invoices"],
  defaults: ["specs", "minutes", "deliverables"],
};

const TEMPLATE_ICONS: Record<FolderTemplate, LucideIcon> = {
  standard: Folder,
  exercice: CalendarRange,
  mois: CalendarDays,
  tiers: UserRound,
  projet: Briefcase,
};

function parseYear(v: string): number | undefined {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1900 && n <= 2100 ? n : undefined;
}

const countFolders = (list: PlannedFolder[]): number =>
  list.reduce((n, f) => n + 1 + countFolders(f.children ?? []), 0);

/* ---------- dialogue ---------- */

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parentId: string | null;
  parentName: string;
  /** Dossier racine de l'arborescence courante (absent à la racine) : il impose sa base. */
  root?: Item;
  /** Noms déjà utilisés dans le dossier de destination. */
  siblings: string[];
  /** Bases qui ont déjà leur dossier racine : on ne peut pas en créer un deuxième. */
  usedBases: FolderBase[];
  /** Espace de documents où créer le dossier quand on est à la racine (partagé par défaut). */
  space?: DocSpace;
  /** Appelé avec les dossiers créés au premier niveau (pour les sélectionner). */
  onCreated?: (items: Item[]) => void;
}

export function NewFolderDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {/* Monté uniquement à l'ouverture : le formulaire repart de zéro à chaque fois. */}
        {props.open && <NewFolderForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function NewFolderForm({
  onOpenChange,
  parentId,
  parentName,
  root,
  siblings,
  usedBases,
  space = "shared",
  onCreated,
}: Props) {
  const { t } = useTranslation(["documents", "common"]);
  const labels = useDocumentLabels();
  const locale = useLocale();
  const nameError = useNameError();
  const { longMonths, shortMonths } = useMemo(
    () => ({ longMonths: monthNames(locale, "long"), shortMonths: monthNames(locale, "short") }),
    [locale],
  );
  const freeBases = FOLDER_BASES.filter((b) => !usedBases.includes(b));
  // À la racine : on choisit une base (obligatoire). Dans un sous-dossier : la base vient du dossier racine,
  // et on choisit un modèle de création (standard, exercice, mois…).
  const atRoot = !root;
  const inheritedBase = root?.folderType;
  const tiers = TIERS_BY_BASE[inheritedBase ?? "none"] ?? TIERS_BY_BASE.none;
  const folders = useAddFolder();
  const thisYear = new Date().getFullYear();

  const [base, setBase] = useState<FolderBase | null>(null);
  const [type, setType] = useState<FolderTemplate>("standard");
  const [name, setName] = useState(atRoot ? "" : t("newFolder.defaults.folder"));
  const [fromYear, setFromYear] = useState(String(thisYear));
  const [toYear, setToYear] = useState(String(thisYear));
  const [withMonths, setWithMonths] = useState(false);
  const [monthsYear, setMonthsYear] = useState(String(thisYear));
  const [months, setMonths] = useState<Set<number>>(() => new Set(MONTHS));
  const [groupInYear, setGroupInYear] = useState(true);
  const [subfolders, setSubfolders] = useState({
    tiers: new Set(tiers.defaults),
    projet: new Set<string>(PROJECT_SUBFOLDERS.defaults),
  });
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Sous-dossiers proposés : valeur cochée et nom du dossier créé. */
  const subfolderOptions = useMemo(
    () => ({
      tiers: tiers.options.map((o) => ({ value: o, label: o })),
      projet: PROJECT_SUBFOLDERS.options.map((o) => ({ value: o, label: t(`newFolder.projectSubfolders.${o}`) })),
    }),
    [tiers, t],
  );

  const defaultNames = [
    "",
    t("newFolder.defaults.folder"),
    t("newFolder.defaults.project"),
    tiers.defaultName,
    ...FOLDER_BASES.map((b) => FOLDER_BASE_INFO[b].plural),
  ];

  const changeBase = (b: FolderBase) => {
    setBase(b);
    // Nom proposé (« Fournisseurs »…) tant que l'utilisateur n'a pas saisi le sien.
    if (defaultNames.includes(name.trim())) setName(FOLDER_BASE_INFO[b].plural);
  };

  const changeType = (next: FolderTemplate) => {
    setType(next);
    setSubmitted(false);
    if (defaultNames.includes(name.trim())) {
      setName(
        next === "tiers"
          ? tiers.defaultName
          : next === "projet"
            ? t("newFolder.defaults.project")
            : t("newFolder.defaults.folder"),
      );
    }
  };

  /* plan des dossiers à créer, ou erreur à afficher */
  const { plan, error: planError } = useMemo((): { plan: PlannedFolder[]; error?: string } => {
    if (atRoot) {
      if (!freeBases.length) return { plan: [], error: t("newFolder.errors.allBasesUsed") };
      if (!base) return { plan: [], error: t("newFolder.errors.chooseBase") };
      if (usedBases.includes(base))
        return {
          plan: [],
          error: t("newFolder.errors.baseExists", {
            base: labels.folderBase(base).toLocaleLowerCase(intlLocale(locale)),
          }),
        };
      const err = nameError(name);
      return err ? { plan: [], error: err } : { plan: [{ name: name.trim() }] };
    }
    switch (type) {
      case "standard": {
        const err = nameError(name);
        return err ? { plan: [], error: err } : { plan: [{ name: name.trim() }] };
      }
      case "exercice": {
        const from = parseYear(fromYear);
        const to = parseYear(toYear);
        if (!from || !to) return { plan: [], error: t("newFolder.errors.yearsRange") };
        if (to < from) return { plan: [], error: t("newFolder.errors.yearOrder") };
        if (to - from >= MAX_YEARS) return { plan: [], error: t("newFolder.errors.maxYears", { max: MAX_YEARS }) };
        return {
          plan: Array.from({ length: to - from + 1 }, (_, i) => ({
            name: String(from + i),
            children: withMonths ? MONTHS.map((m) => ({ name: monthFolder(m, longMonths) })) : undefined,
          })),
        };
      }
      case "mois": {
        const year = parseYear(monthsYear);
        if (!year) return { plan: [], error: t("newFolder.errors.yearRange") };
        if (!months.size) return { plan: [], error: t("newFolder.errors.noMonth") };
        const list = MONTHS.filter((i) => months.has(i)).map((i) => ({ name: monthFolder(i, longMonths) }));
        return { plan: groupInYear ? [{ name: String(year), children: list }] : list };
      }
      case "tiers":
      case "projet": {
        const err = nameError(name);
        if (err) return { plan: [], error: err };
        const chosen = subfolderOptions[type].filter((o) => subfolders[type].has(o.value));
        return { plan: [{ name: name.trim(), children: chosen.map((c) => ({ name: c.label })) }] };
      }
    }
  }, [
    atRoot,
    freeBases.length,
    usedBases,
    base,
    type,
    name,
    fromYear,
    toYear,
    withMonths,
    monthsYear,
    months,
    groupInYear,
    subfolders,
    tiers,
    t,
    nameError,
    longMonths,
    subfolderOptions,
  ]);

  // Un dossier du même niveau porte déjà ce nom : erreur affichée tout de suite, sans attendre la validation.
  const duplicate = plan
    .map((f) => (isDuplicateName(f.name, siblings) ? labels.duplicateName(f.name) : undefined))
    .find(Boolean);
  const error = planError ?? duplicate;
  const total = countFolders(plan);

  const submit = async () => {
    setSubmitted(true);
    if (error || !total) return;
    setSaving(true);
    const top: Item[] = [];
    const make = async (list: PlannedFolder[], parent: string | null, depth: number) => {
      for (const f of list) {
        // La base n'est envoyée que pour un dossier racine ; le serveur l'applique ensuite aux sous-dossiers.
        const item = await folders.add(f.name, parent, parent === null ? (base ?? undefined) : undefined, space);
        if (depth === 0) top.push(item);
        if (f.children?.length) await make(f.children, item.id, depth + 1);
      }
    };
    try {
      await make(plan, parentId, 0);
      toast.success(
        total === 1
          ? t("newFolder.created", { name: top[0]?.name ?? "" })
          : t("newFolder.createdCount", { count: total }),
      );
      onCreated?.(top);
      onOpenChange(false);
    } catch (err) {
      toast.error((err as Error).message);
      await folders.refresh();
    } finally {
      setSaving(false);
    }
  };

  const toggleSub = (kind: "tiers" | "projet", option: string, on: boolean) =>
    setSubfolders((prev) => {
      const next = new Set(prev[kind]);
      if (on) next.add(option);
      else next.delete(option);
      return { ...prev, [kind]: next };
    });

  const showError = (submitted || Boolean(duplicate)) && error;
  const nameField = (label: string) => (
    <div className="grid gap-2">
      <Label htmlFor="folder-name">{label}</Label>
      <Input
        id="folder-name"
        value={name}
        autoFocus={!atRoot}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setName(e.target.value)}
        aria-invalid={Boolean(showError)}
        autoComplete="off"
        className="h-11"
      />
    </div>
  );

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>{atRoot ? t("newFolder.titleRoot") : t("newFolder.title")}</DialogTitle>
        <DialogDescription>{t("newFolder.in", { name: parentName })}</DialogDescription>
      </DialogHeader>

      {atRoot ? (
        /* ---------- racine : base obligatoire + nom ---------- */
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="folder-base">{t("newFolder.base")}</Label>
            <Select
              items={FOLDER_BASES.map((b) => ({ value: b, label: labels.folderBase(b) }))}
              value={base}
              onValueChange={(v) => v && changeBase(v as FolderBase)}
            >
              <SelectTrigger
                id="folder-base"
                className="h-11 w-full"
                aria-invalid={Boolean(submitted && !base)}
                autoFocus
              >
                <SelectValue placeholder={t("newFolder.basePlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                {FOLDER_BASES.map((b) => {
                  const Icon = FOLDER_BASE_ICONS[b];
                  return (
                    <SelectItem key={b} value={b} disabled={usedBases.includes(b)}>
                      <FolderGlyph type={b} className="h-3.5 w-4 shrink-0" />
                      <Icon className="text-muted-foreground" />
                      {labels.folderBase(b)}
                      {usedBases.includes(b) && (
                        <span className="text-muted-foreground ml-auto text-xs">{t("newFolder.alreadyCreated")}</span>
                      )}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-sm">
              {freeBases.length ? t("newFolder.baseHint") : t("newFolder.allBasesUsedHint")}
            </p>
          </div>
          {nameField(t("newFolder.name"))}
          {showError && <p className="text-destructive text-sm">{error}</p>}
        </div>
      ) : (
        /* ---------- sous-dossier : base héritée + modèle de création ---------- */
        <>
          {inheritedBase && (
            <div className="bg-muted/50 flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm">
              <FolderGlyph type={inheritedBase} className="h-4 w-5 shrink-0" />
              <p className="min-w-0">
                <span className="font-medium">
                  {t("newFolder.inheritedBase", { base: labels.folderBase(inheritedBase) })}
                </span>
                <span className="text-muted-foreground block truncate">
                  {t("newFolder.inheritedFrom", { name: root?.name ?? "" })}
                </span>
              </p>
            </div>
          )}

          <div className="grid gap-2">
            <Label id="folder-template-label">{t("newFolder.create")}</Label>
            <div role="radiogroup" aria-labelledby="folder-template-label" className="flex flex-wrap gap-1.5">
              {FOLDER_TEMPLATES.map((template) => {
                const Icon = TEMPLATE_ICONS[template];
                const active = template === type;
                return (
                  <button
                    key={template}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => changeType(template)}
                    className={cn("flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors", {
                      "border-primary bg-primary/10 text-foreground font-medium": active,
                      "hover:bg-muted text-muted-foreground": !active,
                    })}
                  >
                    <Icon className="size-3.5" />
                    {labels.template(template, inheritedBase).label}
                  </button>
                );
              })}
            </div>
            <p className="text-muted-foreground text-sm">{labels.template(type, inheritedBase).description}</p>
          </div>

          {/* champs propres au modèle */}
          <div key={type} className="animate-in fade-in slide-in-from-top-1 grid gap-4 duration-200">
            {type === "standard" && nameField(t("newFolder.name"))}
            {type === "tiers" && nameField(labels.tiersNameLabel(inheritedBase))}
            {type === "projet" && nameField(t("newFolder.projectName"))}

            {type === "exercice" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="year-from">{t("newFolder.fromYear")}</Label>
                    <Input
                      id="year-from"
                      type="number"
                      inputMode="numeric"
                      value={fromYear}
                      onChange={(e) => setFromYear(e.target.value)}
                      aria-invalid={Boolean(showError)}
                      className="h-11"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="year-to">{t("newFolder.toYear")}</Label>
                    <Input
                      id="year-to"
                      type="number"
                      inputMode="numeric"
                      value={toYear}
                      onChange={(e) => setToYear(e.target.value)}
                      aria-invalid={Boolean(showError)}
                      className="h-11"
                    />
                  </div>
                </div>
                <Label className="flex items-center gap-2 font-normal">
                  <Checkbox checked={withMonths} onCheckedChange={(v) => setWithMonths(Boolean(v))} />
                  {t("newFolder.withMonths")}
                </Label>
              </>
            )}

            {type === "mois" && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="months-year">{t("newFolder.year")}</Label>
                  <Input
                    id="months-year"
                    type="number"
                    inputMode="numeric"
                    value={monthsYear}
                    onChange={(e) => setMonthsYear(e.target.value)}
                    className="h-11 w-32"
                  />
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label id="months-label">{t("newFolder.months")}</Label>
                    <div className="flex gap-3 text-xs">
                      <button
                        type="button"
                        className="text-primary hover:underline"
                        onClick={() => setMonths(new Set(MONTHS))}
                      >
                        {t("newFolder.allMonths")}
                      </button>
                      <button
                        type="button"
                        className="text-primary hover:underline"
                        onClick={() => setMonths(new Set())}
                      >
                        {t("newFolder.noMonths")}
                      </button>
                    </div>
                  </div>
                  <div role="group" aria-labelledby="months-label" className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                    {MONTHS.map((i) => {
                      const on = months.has(i);
                      return (
                        <button
                          key={i}
                          type="button"
                          aria-pressed={on}
                          onClick={() =>
                            setMonths((prev) => {
                              const next = new Set(prev);
                              if (on) next.delete(i);
                              else next.add(i);
                              return next;
                            })
                          }
                          className={cn("h-8 rounded-md border text-xs transition-colors", {
                            "border-primary bg-primary/10 font-medium": on,
                            "text-muted-foreground hover:bg-muted": !on,
                          })}
                        >
                          {shortMonths[i]}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <Label className="flex items-center gap-2 font-normal">
                  <Checkbox checked={groupInYear} onCheckedChange={(v) => setGroupInYear(Boolean(v))} />
                  {t("newFolder.groupInYear", { year: monthsYear || t("newFolder.yearPlaceholder") })}
                </Label>
              </>
            )}

            {(type === "tiers" || type === "projet") && (
              <div className="grid gap-2">
                <Label id="subfolders-label">{t("newFolder.subfolders")}</Label>
                <div role="group" aria-labelledby="subfolders-label" className="grid gap-2 sm:grid-cols-2">
                  {subfolderOptions[type].map((o) => (
                    <Label key={o.value} className="flex items-center gap-2 font-normal">
                      <Checkbox
                        checked={subfolders[type].has(o.value)}
                        onCheckedChange={(v) => toggleSub(type, o.value, Boolean(v))}
                      />
                      {o.label}
                    </Label>
                  ))}
                </div>
              </div>
            )}

            {showError && <p className="text-destructive text-sm">{error}</p>}
          </div>
        </>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          {t("common:actions.cancel")}
        </Button>
        <Button type="submit" disabled={saving || Boolean(showError) || (atRoot && !freeBases.length)}>
          {saving ? t("newFolder.creating") : t("newFolder.submit", { count: total })}
        </Button>
      </DialogFooter>
    </form>
  );
}
