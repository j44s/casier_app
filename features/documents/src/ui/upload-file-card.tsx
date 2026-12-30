"use client";

import { BadgeCheck, CircleAlert, CircleCheck, CopyX, Files, Lock, ScanSearch, SunDim, X } from "lucide-react";
import type * as React from "react";

import { ExtensionIcon } from "./file-icon";
import type { FileWarning } from "../domain/import-rules";
import type { Item } from "../domain/item";
import { pathTo, type ItemMap } from "../domain/tree";
import { formatBytes } from "../domain/format";
import { Tooltip, TooltipContent, TooltipTrigger } from "@casier/ui/components/tooltip";
import { cn } from "@casier/ui/lib/utils";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { formatNumber } from "@casier/core/i18n";

type Status = "pending" | "uploading" | "done" | "error";

/** Un fichier de la liste du dépôt. */
export type Pending = {
  id: string;
  file: File;
  preview: string | null;
  status: Status;
  progress: number;
  error?: string;
  /** Analyse Factur-X : en cours, puis résultat. */
  facturX: "checking" | boolean;
  /** Vérification du fichier (conformité, empreinte, qualité) : en cours, puis empreinte (`null` si indisponible). */
  hash: "checking" | string | null;
  /** Avertissements trouvés dans le fichier lui-même (PDF protégé, photo petite ou sombre). */
  warnings: FileWarning[];
};

/**
 * Ce que le casier contient déjà : `existing`, le même contenu (doublon : erreur) ; `inBatch`, un fichier identique
 * plus haut dans la liste (erreur) ; `similar`, le même nom avec un autre contenu (avertissement).
 */
export type Matches = { existing: Item[]; inBatch: boolean; similar: Item[] };

export const isDuplicate = (m: Matches | undefined) => !!m && (m.existing.length > 0 || m.inBatch);

/** Avertissements d'un fichier : les siens et, s'il a un homonyme dans le casier, « similar ». */
export const warningsOf = (item: Pending, m: Matches | undefined): FileWarning[] =>
  m && m.similar.length > 0 ? [...item.warnings, "similar"] : item.warnings;

/** Pastille ronde des contrôles du fichier ; plusieurs pastilles se chevauchent comme un groupe d'avatars. */
const CHIP =
  "animate-in zoom-in-50 grid size-7 place-items-center rounded-full shadow-sm ring-2 ring-background duration-300";
const WARNING_CHIP = "bg-amber-500 text-white dark:bg-amber-400 dark:text-amber-950";

/**
 * Pastille d'une vérification en cours : l'icône du contrôle, estompée, entourée d'un anneau qui tourne. Elle laisse
 * place au résultat (pastille colorée) ou disparaît si le contrôle ne trouve rien.
 */
function CheckingChip({ icon: Icon, label }: { icon: typeof BadgeCheck; label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span className={cn(CHIP, "bg-background text-muted-foreground relative")} role="status" />}
      >
        <Icon className="size-3.5 opacity-50" aria-label={label} />
        <span
          aria-hidden
          className="border-primary/15 border-t-primary absolute inset-0 animate-spin rounded-full border-2 motion-reduce:animate-none"
        />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Pastille de résultat, avec son infobulle. */
function Chip({
  icon: Icon,
  label,
  className,
  children,
}: {
  icon: typeof BadgeCheck;
  label: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span className={cn(CHIP, className)} />}>
        <Icon className="size-4" aria-label={label} />
      </TooltipTrigger>
      <TooltipContent className="max-w-72">{children}</TooltipContent>
    </Tooltip>
  );
}

/** Emplacement d'un fichier du casier : « Clients › Durand », ou `root` à la racine. */
const placeOf = (map: ItemMap, it: Item, root: string) =>
  pathTo(map, it.parentId)
    .map((p) => p.name)
    .join(" › ") || root;

const WARNING_ICONS: Record<FileWarning, typeof BadgeCheck> = {
  protected: Lock,
  "low-resolution": ScanSearch,
  dark: SunDim,
  similar: Files,
};

/** Clé de traduction de chaque avertissement (`uploadCard.warnings.*`, `uploadCard.warningDetails.*`). */
const WARNING_KEYS = {
  protected: "protected",
  "low-resolution": "lowResolution",
  dark: "dark",
  similar: "similar",
} as const satisfies Record<FileWarning, string>;

export function FileCard({
  item,
  matches,
  map,
  onRemove,
}: {
  item: Pending;
  matches: Matches;
  map: ItemMap;
  onRemove: () => void;
}) {
  const { t } = useTranslation("documents");
  const locale = useLocale();
  const { file, preview, status, progress, error, facturX, hash } = item;
  const root = t("uploadCard.root");
  const warningLabel = (w: FileWarning) => t(`uploadCard.warnings.${WARNING_KEYS[w]}`);
  const warningDetail = (w: FileWarning, similar: Item | undefined) =>
    w !== "similar"
      ? t(`uploadCard.warningDetails.${WARNING_KEYS[w]}`)
      : similar
        ? t("uploadCard.warningDetails.similar", { name: similar.name, place: placeOf(map, similar, root) })
        : warningLabel(w);
  const done = status === "done";
  const duplicate = !done && isDuplicate(matches);
  // Un fichier qui ne sera pas importé (erreur, doublon) n'a pas besoin d'avertissement.
  const warnings = done || status === "error" || duplicate ? [] : warningsOf(item, matches);
  const first = matches.existing[0];
  const where = first ? placeOf(map, first, root) : "";
  const chips = facturX !== false || hash === "checking" || duplicate || warnings.length > 0;
  return (
    <li
      className={cn(
        "bg-popover text-popover-foreground ring-foreground/10 group animate-in fade-in-0 zoom-in-95 relative flex flex-col overflow-hidden rounded-xl shadow-sm ring-1 duration-200",
        (status === "error" || duplicate) && "ring-destructive/40",
        !duplicate && status === "pending" && warnings.length > 0 && "ring-amber-500/50",
      )}
    >
      <div className="bg-muted/60 relative grid h-24 place-items-center overflow-hidden">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- aperçu local (URL blob)
          <img src={preview} alt="" className="size-full object-cover" />
        ) : (
          <ExtensionIcon name={file.name} className="h-12 w-9 drop-shadow-sm" />
        )}
        {done && (
          <span className="animate-in zoom-in-50 absolute inset-0 grid place-items-center bg-emerald-500/15 duration-300">
            <CircleCheck className="size-8 rounded-full bg-white text-emerald-600" />
          </span>
        )}
        {chips && (
          // Contrôles du fichier : pastilles qui se chevauchent (et s'écartent au survol), sur le modèle des avatars.
          // Ordre : Factur-X (information), avertissements (orange), doublon (erreur, rouge).
          <div className="absolute top-2 left-2 flex -space-x-2 *:transition-[margin] hover:space-x-0.5">
            {facturX === "checking" && <CheckingChip icon={BadgeCheck} label={t("uploadCard.facturXChecking")} />}
            {facturX === true && (
              <Chip
                icon={BadgeCheck}
                label={t("uploadCard.facturX")}
                className="bg-background text-emerald-600 dark:text-emerald-400"
              >
                {t("uploadCard.facturX")}
              </Chip>
            )}
            {hash === "checking" && <CheckingChip icon={CopyX} label={t("uploadCard.checking")} />}
            {warnings.map((w) => (
              <Chip key={w} icon={WARNING_ICONS[w]} label={warningLabel(w)} className={WARNING_CHIP}>
                {warningDetail(w, matches.similar[0])} {t("uploadCard.notImported")}
              </Chip>
            ))}
            {duplicate && (
              <Chip icon={CopyX} label={t("uploadCard.duplicate")} className="bg-destructive text-white">
                {first
                  ? matches.existing.length > 1
                    ? t("uploadCard.duplicateOfMore", {
                        name: first.name,
                        place: where,
                        count: matches.existing.length - 1,
                      })
                    : t("uploadCard.duplicateOf", { name: first.name, place: where })
                  : t("uploadCard.sameInList")}
              </Chip>
            )}
          </div>
        )}
        {status !== "uploading" && (
          <button
            type="button"
            onClick={onRemove}
            className="bg-background/90 text-muted-foreground hover:text-foreground absolute top-2 right-2 grid size-7 place-items-center rounded-full opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
            aria-label={t("uploadCard.remove", { name: file.name })}
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="grid gap-1 px-3 py-2">
        <p className="truncate text-sm font-medium" title={file.name}>
          {file.name}
        </p>
        {status === "uploading" ? (
          <div className="grid gap-1">
            <div className="bg-muted h-1.5 overflow-hidden rounded-full">
              <div
                className="bg-primary h-full rounded-full transition-[width] duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-muted-foreground text-xs tabular-nums">
              {formatNumber(locale, Math.round(progress) / 100, { style: "percent" })}
            </p>
          </div>
        ) : status === "error" ? (
          <p className="text-destructive flex items-start gap-1 text-xs" title={error}>
            <CircleAlert className="mt-px size-3.5 shrink-0" />
            <span className="line-clamp-2">{error}</span>
          </p>
        ) : (
          <p className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
            <span>{formatBytes(file.size, locale)}</span>
            {done ? (
              <span className="font-medium text-emerald-600 dark:text-emerald-400">{t("uploadCard.imported")}</span>
            ) : duplicate ? (
              <span
                className="text-destructive truncate font-medium"
                title={first ? `${where} › ${first.name}` : undefined}
              >
                {first ? t("uploadCard.alreadyIn") : t("uploadCard.inDouble")}
              </span>
            ) : warnings.length > 0 ? (
              <span
                className="truncate font-medium text-amber-600 dark:text-amber-400"
                title={t("uploadCard.willNotImport", { list: warnings.map(warningLabel).join(" · ") })}
              >
                {t("uploadCard.review")}
              </span>
            ) : hash === "checking" ? (
              <span>{t("uploadCard.verifying")}</span>
            ) : (
              <span>{t("uploadCard.ready")}</span>
            )}
          </p>
        )}
      </div>
    </li>
  );
}
