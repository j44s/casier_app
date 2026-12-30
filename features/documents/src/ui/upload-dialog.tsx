"use client";

import { ClockArrowDown, CloudUpload, ListChecks, Trash2, TriangleAlert, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import type * as React from "react";
import { toast } from "sonner";

import { DocumentViewer } from "./viewer/document-viewer";
import { FileCard, isDuplicate, type Matches, type Pending, warningsOf } from "./upload-file-card";
import { useServices } from "@casier/account/lib/access-store";
import { useItems } from "../application/use-items";
import { detectFacturX, inspectFile, useUploadFile } from "../application/use-upload";
import { duplicatesOf } from "../domain/duplicate";
import { depositError, MAX_FILES, MAX_TOTAL_BYTES, similarOf } from "../domain/import-rules";
import { INBOX_NAME } from "../domain/inbox";
import type { Item } from "../domain/item";
import { FullscreenDialog, FullscreenDialogClose } from "@casier/ui/components/fullscreen-dialog";
import { Alert, AlertDescription, AlertTitle } from "@casier/ui/components/alert";
import { Button } from "@casier/ui/components/button";
import { cn } from "@casier/ui/lib/utils";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { useDocumentLabels } from "./use-labels";

/** Largeur maximale du contenu du dépôt. */
const CONTAINER = "page-container";

/**
 * Les deux façons d'importer. Dans les deux cas les fichiers arrivent dans « Documents à classer » (le serveur y
 * range tout fichier sans dossier) ; « Classer maintenant » ouvre ensuite le viewer sur eux, panneau de
 * qualification ouvert, pour choisir leur type et remplir le formulaire un par un.
 */
type Intent = "later" | "now";

const NO_MATCH: Matches = { existing: [], inBatch: false, similar: [] };

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Dépôt de documents en plein écran, sur le modèle de la recherche :
 * une grande zone de glisser-déposer au centre, puis la grille des fichiers à importer.
 */
export function UploadDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation(["documents", "common"]);
  const labels = useDocumentLabels();
  const [items, setItems] = useState<Pending[]>([]);
  /** Action choisie pour l'import en cours (libellé du bouton « en cours »). */
  const [intent, setIntent] = useState<Intent | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  /** Change à chaque remise à zéro : un import en cours d'une session abandonnée n'ouvre pas la visionneuse. */
  const session = useRef(0);
  const uploadFile = useUploadFile();
  const { items: allItems, map } = useItems();
  const canUpdate = useServices().can("documents", "update");
  const [preview, setPreview] = useState<{ items: Item[]; index: number | null }>({ items: [], index: null });

  const uploading = items.some((i) => i.status === "uploading");
  const done = items.filter((i) => i.status === "done");
  const errors = items.filter((i) => i.status === "error");
  const totalSize = items.reduce((s, i) => s + i.file.size, 0);
  const matches = new Map<string, Matches>(
    items.map((item, index) => {
      const { hash } = item;
      // Empreinte pas encore calculée (« checking ») ou indisponible : rien à comparer. Un fichier importé est
      // dans la liste du casier : ce n'est ni un doublon ni un homonyme de lui-même.
      if (hash === null || hash === "checking" || item.status === "done") return [item.id, NO_MATCH];
      return [
        item.id,
        {
          existing: duplicatesOf(allItems, hash),
          inBatch: items.slice(0, index).some((other) => other.hash === hash),
          similar: similarOf(allItems, item.file.name, hash),
        },
      ];
    }),
  );
  const notDone = items.filter((i) => i.status !== "done");
  const duplicateCount = notDone.filter((i) => isDuplicate(matches.get(i.id))).length;
  /** Fichier vérifié, sans doublon, mais avec un avertissement (« À vérifier ») : il n'est pas importé non plus. */
  const toReview = (i: Pending) =>
    i.status === "pending" &&
    i.hash !== "checking" &&
    !isDuplicate(matches.get(i.id)) &&
    warningsOf(i, matches.get(i.id)).length > 0;
  /**
   * Fichiers importables : seulement les fichiers valides (« Prêt »). Un doublon, un fichier en erreur (non conforme,
   * format refusé, trop volumineux) ou à vérifier (avertissement) n'est pas importé ; Factur-X n'est qu'une
   * information. Tant qu'une vérification tourne, on ne sait pas encore : les actions attendent.
   */
  const ready = items.filter(
    (i) => i.status === "pending" && i.hash !== "checking" && !isDuplicate(matches.get(i.id)) && !toReview(i),
  );
  const checking = items.some((i) => i.status === "pending" && i.hash === "checking");
  const canImport = !uploading && !checking && ready.length > 0;
  const warningCount = items.filter(toReview).length;
  /** Fichiers qui ne seront pas importés : en erreur, en double ou à vérifier. */
  const failed = notDone.filter((i) => i.status === "error" || isDuplicate(matches.get(i.id)) || toReview(i));

  const addFiles = (list: FileList | File[] | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    // Limites du dépôt : nombre de fichiers (les suivants ne sont pas ajoutés), puis taille totale des fichiers
    // valides (ceux qui la dépasseraient sont en erreur).
    const room = Math.max(0, MAX_FILES - items.length);
    if (files.length > room) {
      toast.warning(t("upload.tooMany", { max: MAX_FILES }), {
        description: t("upload.notAdded", { count: files.length - room }),
      });
    }
    // Tout fichier est accepté dans la liste : format, taille et contenu sont contrôlés ensuite, pendant la
    // vérification (pastille de chargement), puis le fichier passe en erreur s'il ne convient pas. Seule la taille
    // totale du dépôt se décide ici, dans l'ordre d'ajout, en ne comptant que les fichiers qui peuvent passer.
    let total = items
      .filter((i) => i.status !== "error" && !depositError(i.file.name, i.file.size))
      .reduce((sum, i) => sum + i.file.size, 0);
    const added = files.slice(0, room).map<Pending>((file) => {
      const rejected = depositError(file.name, file.size);
      const overTotal = !rejected && total + file.size > MAX_TOTAL_BYTES;
      if (!rejected && !overTotal) total += file.size;
      return {
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        preview: !rejected && file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
        status: "pending",
        progress: 0,
        // Factur-X n'a de sens que pour un fichier qui pourra être importé.
        facturX: rejected || overTotal ? false : "checking",
        hash: "checking",
        warnings: [],
        ...(overTotal ? { error: "totalLimit" } : {}),
      };
    });
    setItems((prev) => [...prev, ...added]);
    for (const item of added) {
      if (item.facturX === "checking") {
        // Analyse Factur-X simulée ; un fichier retiré ou refusé entre-temps est ignoré.
        detectFacturX(item.file)
          .catch(() => false)
          .then((facturX) =>
            setItems((prev) => prev.map((i) => (i.id === item.id && i.status !== "error" ? { ...i, facturX } : i))),
          );
      }
      // Vérification du fichier : format et taille (sans lire le fichier), puis conformité, PDF protégé, qualité
      // d'une image, empreinte (doublons). Souvent instantanée : l'indicateur reste un minimum, pour qu'on voie que
      // la vérification a eu lieu.
      const rejected = item.error ?? depositError(item.file.name, item.file.size);
      const inspection = rejected
        ? Promise.resolve({ error: rejected, hash: null, warnings: [] })
        : inspectFile(item.file);
      Promise.all([inspection, wait(500 + Math.random() * 700)]).then(([result]) =>
        setItems((prev) =>
          prev.map((i) =>
            i.id !== item.id
              ? i
              : result.error
                ? { ...i, hash: null, facturX: false, status: "error", error: result.error }
                : { ...i, hash: result.hash, warnings: result.warnings },
          ),
        ),
      );
    }
  };

  const remove = (id: string) =>
    setItems((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item?.preview) URL.revokeObjectURL(item.preview);
      return prev.filter((i) => i.id !== id);
    });

  /** Retire d'un coup les fichiers qui ne seront pas importés (erreurs et doublons). */
  const removeFailed = () => {
    const ids = new Set(failed.map((i) => i.id));
    setItems((prev) => {
      prev.forEach((i) => ids.has(i.id) && i.preview && URL.revokeObjectURL(i.preview));
      return prev.filter((i) => !ids.has(i.id));
    });
  };

  const clearAll = () => {
    session.current += 1;
    setItems((prev) => {
      prev.forEach((i) => i.preview && URL.revokeObjectURL(i.preview));
      return [];
    });
  };

  const patch = (id: string, change: Partial<Pending>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...change } : i)));

  /**
   * Import réel (POST /api/upload) dans « Documents à classer », tous les fichiers en parallèle. Une fois terminé,
   * la fenêtre se ferme ; avec « Classer maintenant », le viewer s'ouvre sur les fichiers importés.
   */
  const startUpload = async (mode: Intent) => {
    const current = session.current;
    setIntent(mode);

    const results = await Promise.all(
      ready.map(async (item) => {
        patch(item.id, { status: "uploading", progress: 0 });
        try {
          const uploaded = await uploadFile(item.file, null, (loaded) =>
            patch(item.id, { progress: Math.min(99, (loaded / (item.file.size || 1)) * 100) }),
          );
          patch(item.id, { status: "done", progress: 100 });
          return uploaded;
        } catch (err) {
          patch(item.id, { status: "error", error: (err as Error).message });
          return null;
        }
      }),
    );

    setIntent(null);
    const uploaded = results.filter((it): it is Item => it !== null);
    if (current !== session.current || uploaded.length === 0) return;
    const classify = () => setPreview({ items: uploaded, index: 0 });
    if (mode === "later") {
      toast.success(t("upload.doneToast"), {
        description: t("upload.doneDetail", { count: uploaded.length, inbox: INBOX_NAME }),
        ...(canUpdate ? { action: { label: t("upload.classify"), onClick: classify } } : {}),
      });
    }
    // « Classer maintenant » : pas de message, il masquerait les boutons du panneau ; le viewer suffit.
    // Laisse voir les coches un instant, puis quitte le dépôt (vers le viewer pour « Classer maintenant »).
    window.setTimeout(() => {
      if (current !== session.current) return;
      onOpenChange(false);
      clearAll();
      if (mode === "now") classify();
    }, 600);
  };

  const onDragEnter = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  };
  const onDragLeave = () => {
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  };
  const onDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer.types.includes("Files")) e.preventDefault();
  };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  return (
    <>
      <FullscreenDialog
        open={open}
        onOpenChange={(o) => {
          onOpenChange(o);
          if (!o) clearAll();
        }}
        title={t("upload.title")}
        containerClassName={CONTAINER}
        // En haut de l'écran (et non à 10 % de la hauteur) : la liste des fichiers a toute la place.
        className="pt-4 sm:pt-6"
        // Un fichier lâché n'importe où sur l'écran est ajouté.
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        {/* en-tête */}
        <div className="bg-popover text-popover-foreground ring-foreground/10 flex flex-wrap items-center gap-3 rounded-2xl px-5 py-3 shadow-2xl ring-1">
          <Upload className="text-muted-foreground size-5 shrink-0" />
          <h2 className="text-lg font-semibold">{t("upload.title")}</h2>
          <div className="ml-auto flex items-center gap-2">
            <FullscreenDialogClose
              className="text-muted-foreground hover:text-foreground hidden shrink-0 rounded-md border px-1.5 py-0.5 text-[11px] font-medium sm:block"
              aria-label={t("common:actions.close")}
            >
              {t("upload.escape")}
            </FullscreenDialogClose>
          </div>
        </div>

        {/* zone de dépôt */}
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className={cn(
            "group mt-3 grid w-full place-items-center gap-3 rounded-2xl border-2 border-dashed px-6 text-center transition-all duration-200",
            { "py-20": items.length === 0, "py-10": items.length !== 0 },
            {
              "border-primary bg-primary/10 text-primary scale-[1.01]": dragging,
              "bg-popover/95 text-popover-foreground hover:border-primary/60 border-foreground/20": !dragging,
            },
          )}
        >
          <span
            className={cn("grid size-16 place-items-center rounded-full transition-transform duration-300", {
              "bg-primary text-primary-foreground -translate-y-1 scale-110": dragging,
              "bg-primary/10 text-primary": !dragging,
            })}
          >
            <CloudUpload className="size-8" />
          </span>
          <span className="text-lg font-semibold">{dragging ? t("upload.dropNow") : t("upload.dragHere")}</span>
          <span className="text-muted-foreground text-sm">
            {t("upload.or")}{" "}
            <span className="text-primary font-medium group-hover:underline">{t("upload.browse")}</span>
          </span>
          <span className="text-muted-foreground text-xs">{labels.depositHint}</span>
        </button>
        <input
          ref={fileInput}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {/* fichiers à importer */}
        {items.length > 0 && (
          <section className="animate-in fade-in-0 slide-in-from-top-2 mt-6 duration-300">
            <div className="bg-popover text-popover-foreground ring-foreground/10 mb-3 flex flex-wrap items-center gap-3 rounded-xl px-4 py-2.5 shadow-sm ring-1">
              <p className="text-sm">
                <span className="font-semibold">{t("upload.files", { count: items.length })}</span>{" "}
                <span className="text-muted-foreground">
                  · {labels.bytes(totalSize)}
                  {done.length > 0 && ` · ${t("upload.imported", { count: done.length })}`}
                  {errors.length > 0 && ` · ${t("upload.inError", { count: errors.length })}`}
                </span>
                {duplicateCount > 0 && (
                  <span className="text-destructive font-medium">
                    {" "}
                    · {t("upload.duplicates", { count: duplicateCount })}
                  </span>
                )}
                {warningCount > 0 && (
                  <span className="font-medium text-amber-600 dark:text-amber-400">
                    {" "}
                    · {t("upload.toReview", { count: warningCount })}
                  </span>
                )}
              </p>
              <div className="ml-auto flex items-center gap-2">
                {failed.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={removeFailed} disabled={uploading}>
                    <X /> {t("upload.removeFailed", { count: failed.length })}
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={clearAll} disabled={uploading}>
                  <Trash2 /> {t("upload.removeAll")}
                </Button>
                {!(done.length > 0 && ready.length === 0 && !uploading) ? (
                  <>
                    <Button
                      variant={canUpdate ? "outline" : "default"}
                      size="sm"
                      onClick={() => void startUpload("later")}
                      disabled={!canImport}
                    >
                      <ClockArrowDown />
                      {intent === "later" ? t("upload.importing") : t("upload.later")}
                    </Button>
                    {/* Classer = qualifier dans le viewer : réservé à qui peut modifier les documents. */}
                    {canUpdate && (
                      <Button size="sm" onClick={() => void startUpload("now")} disabled={!canImport}>
                        <ListChecks />
                        {intent === "now"
                          ? t("upload.importing")
                          : t("upload.now", { count: Math.max(ready.length, 1) })}
                      </Button>
                    )}
                  </>
                ) : (
                  <Button size="sm" onClick={() => onOpenChange(false)}>
                    {t("common:actions.done")}
                  </Button>
                )}
              </div>
            </div>

            {(failed.length > 0 || checking) && (
              <Alert variant="warning" className="mb-3">
                <TriangleAlert />
                <AlertTitle>{t("upload.alertTitle")}</AlertTitle>
                <AlertDescription>
                  {failed.length > 0 && (
                    <p>
                      {t("upload.notImported", {
                        list: [
                          errors.length > 0 && t("upload.inError", { count: errors.length }),
                          duplicateCount > 0 && t("upload.inDouble", { count: duplicateCount }),
                          warningCount > 0 && t("upload.toReview", { count: warningCount }),
                        ]
                          .filter(Boolean)
                          .join(", "),
                      })}{" "}
                      {t("upload.fixHint", { count: failed.length })}
                    </p>
                  )}
                  {checking && <p>{t("upload.checking")}</p>}
                </AlertDescription>
              </Alert>
            )}

            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {items.map((item) => (
                <FileCard
                  key={item.id}
                  item={item}
                  matches={matches.get(item.id) ?? NO_MATCH}
                  map={map}
                  onRemove={() => remove(item.id)}
                />
              ))}
            </ul>
          </section>
        )}
      </FullscreenDialog>
      <DocumentViewer
        stage="deposit"
        editable={canUpdate}
        items={preview.items}
        index={preview.index}
        onIndexChange={(index) => setPreview((p) => ({ ...p, index }))}
      />
    </>
  );
}
