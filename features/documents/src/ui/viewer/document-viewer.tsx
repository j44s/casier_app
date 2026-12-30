"use client";

import { Building2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useServices } from "@casier/account/lib/access-store";
import { useCurrentCompany } from "@casier/account/lib/current-company";
import { usePdfPages } from "@casier/preview/application/use-pdf-pages";
import { formatBytes, type PreviewFile } from "@casier/preview/domain/file";
import { PreviewViewer } from "@casier/preview/ui/preview-viewer";
import { SplitButton, SplitView } from "@casier/preview/ui/split-view";
import { useUnsavedGuard } from "@casier/preview/ui/unsaved-guard";
import { Switch } from "@casier/ui/components/switch";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";
import { useSeen } from "../../application/use-activity";
import { fileUrl, useItems } from "../../application/use-items";
import { useSplitDocument } from "../../application/use-split";
import type { Item } from "../../domain/item";

import { DocumentPanel, type PanelTab } from "./side/document-panel";
import { accountName, useFormatters } from "./side/use-formatters";

interface Props {
  items: Item[];
  index: number | null;
  onIndexChange: (index: number | null) => void;
  /**
   * Qualification modifiable (droit `documents.update`, fichier hors corbeille). Sinon, le panneau est en lecture
   * seule, et fermé par défaut pendant le dépôt.
   */
  editable?: boolean;
  /**
   * « deposit » : fichiers juste déposés, le panneau est directement le formulaire de qualification. « browse »
   * (par défaut) : onglets Informations, Email et Activités (docs/adr/0008).
   */
  stage?: "deposit" | "browse";
}

/** Fichier du casier vu par l'aperçu (@casier/preview). */
const toPreviewFile = (item: Item): PreviewFile => ({
  id: item.id,
  name: item.name,
  mime: item.mime,
  size: item.size,
  url: fileUrl(item.id),
  downloadUrl: fileUrl(item.id, true),
  version: item.updatedAt,
});

/**
 * Viewer d'un fichier du casier (docs/adr/0008) : la base vient de @casier/preview (`PreviewViewer`), cet
 * écran y ajoute ce qui lui est propre : l'entreprise et « Document vu » dans le bandeau, le panneau latéral
 * (`side/`), et la découpe d'un PDF enregistrée par l'API des documents.
 */
export function DocumentViewer({ items, index, onIndexChange, editable = false, stage = "browse" }: Props) {
  const { t } = useTranslation("documents");
  const locale = useLocale();
  const f = useFormatters();
  const { setSeen } = useSeen();
  const company = useCurrentCompany();
  const { can } = useServices();
  // Onglet du panneau, gardé d'un fichier à l'autre.
  const [tab, setTab] = useState<PanelTab>("info");
  // La liste reçue peut être une copie (fichiers juste importés) : on lit l'état à jour dans le cache.
  const { map } = useItems();
  const listed = index !== null ? items[index] : undefined;
  const item = listed && (map.get(listed.id) ?? listed);
  const file = useMemo(() => item && toPreviewFile(item), [item]);

  // Découper crée des documents et met l'original à la corbeille : création et suppression nécessaires.
  const [canCreate, canDelete] = can([
    ["documents", "create"],
    ["documents", "delete"],
  ]);
  const canSplit = editable && canCreate && canDelete;
  const pdf = usePdfPages(canSplit ? file : null);
  const pageCount = pdf?.pageCount ?? 0;
  const split = useSplitDocument();
  // « split » : écran de découpe, à la place du viewer.
  const [mode, setMode] = useState<"view" | "split">("view");
  // Saisie non enregistrée (panneau ou découpe) : on demande avant de la perdre.
  const { guard, setDirty, dialog } = useUnsavedGuard();

  const go = useCallback(
    (next: number | null) =>
      guard(() => {
        setMode("view");
        onIndexChange(next);
      }),
    [guard, onIndexChange],
  );

  // Un viewer qui se rouvre repart de l'aperçu.
  const opened = item !== undefined;
  useEffect(() => {
    if (opened) setMode("view");
  }, [opened]);

  const facts = item && { size: formatBytes(item.size, locale), date: f.stamp(item.updatedAt) };
  const description =
    facts &&
    (pageCount > 0 ? t("viewer.descriptionPages", { ...facts, count: pageCount }) : t("viewer.description", facts));

  return (
    <>
      <PreviewViewer
        file={file}
        onClose={() => go(null)}
        nav={index !== null ? { index, total: items.length, onChange: go } : undefined}
        description={description}
        badge={
          <span className="hidden max-w-48 shrink-0 items-center gap-1.5 truncate rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium sm:flex">
            <Building2 className="size-3.5 shrink-0" />
            <span className="truncate">{company.name}</span>
          </span>
        }
        headerActions={
          item &&
          stage === "browse" &&
          !item.trashedAt && (
            <label
              title={
                item.seenAt
                  ? t("panel.seenBy", { name: accountName(item.seenBy) ?? "?", date: f.stamp(item.seenAt) })
                  : undefined
              }
              className={cn("flex shrink-0 items-center gap-2 rounded-md px-2 py-1 text-sm font-medium", {
                "cursor-pointer hover:bg-white/10": editable,
                "opacity-70": !editable,
              })}
            >
              <span className="hidden sm:inline">{t("panel.seen")}</span>
              <Switch
                aria-label={t("panel.seen")}
                checked={Boolean(item.seenAt)}
                disabled={!editable}
                onCheckedChange={(checked) => setSeen(item, checked)}
                className="data-unchecked:bg-white/25"
              />
            </label>
          )
        }
        toolbarActions={pageCount > 1 && <SplitButton onClick={() => guard(() => setMode("split"))} />}
        // Hors dépôt, la fiche sert à tous (même en lecture seule) ; pendant le dépôt, le panneau sert à qualifier.
        sideDefaultOpen={editable || stage === "browse"}
        side={
          item && (
            <DocumentPanel
              key={item.id}
              item={item}
              editable={editable}
              stage={stage}
              tab={tab}
              onTabChange={setTab}
              onDirtyChange={setDirty}
            />
          )
        }
        takeover={
          item &&
          mode === "split" &&
          pdf && (
            <SplitView
              name={item.name}
              pdf={pdf}
              pending={split.isPending}
              notice={t("viewer.splitNotice")}
              onDirtyChange={setDirty}
              onExit={() => guard(() => setMode("view"))}
              onValidate={(plan) =>
                split.mutate(
                  { id: item.id, plan },
                  {
                    // L'original est à la corbeille : le viewer se ferme.
                    onSuccess: () => {
                      setDirty(false);
                      setMode("view");
                      onIndexChange(null);
                    },
                  },
                )
              }
            />
          )
        }
      />
      {dialog}
    </>
  );
}
