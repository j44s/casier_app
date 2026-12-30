"use client";

import { useMemo } from "react";

import { intlLocale } from "@casier/core/i18n";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { itemKind, type SortKey } from "../domain/finder";
import type { FolderBase, FolderTemplate } from "../domain/folder-types";
import { formatBytes, formatDate } from "../domain/format";
import { DEPOSIT_FORMATS, type DepositError, MAX_FILE_BYTES, MAX_FILES, MAX_TOTAL_BYTES } from "../domain/import-rules";
import type { DocSpace } from "../domain/private-folder";
import type { Item } from "../domain/item";
import type { DocumentType, InvoiceKind, PaymentMethod, TicketCategory } from "../domain/qualification";
import type {} from "../i18n/messages";

/**
 * Libellés de l'écran dans la langue du profil (ADR 0009) : le domaine renvoie des identifiants (type d'un élément,
 * type de document, erreur de dépôt…), traduits ici. Tailles et dates suivent aussi la langue.
 */
export function useDocumentLabels() {
  const { t } = useTranslation("documents");
  const locale = useLocale();
  return useMemo(() => {
    const bytes = (n: number) => formatBytes(n, locale);
    /** « PDF, PNG ou XML » / « PDF, PNG or XML ». */
    const formats = new Intl.ListFormat(intlLocale(locale), { type: "disjunction" }).format(
      DEPOSIT_FORMATS.map((f) => f.label),
    );

    /** Type affiché d'un élément : « Dossier client », « Image PNG », « Document PDF »… */
    const kind = (item: Item) => {
      const k = itemKind(item);
      if (k.id === "folder") return t("kinds.folder", { context: k.base });
      if ("ext" in k) return t(`kinds.${k.id}`, { ext: k.ext });
      return t(`kinds.${k.id}`);
    };

    /** Type de document, précisé par la catégorie pour un ticket (« Ticket de caisse - Carburant »). */
    const documentType = (type: DocumentType, category?: TicketCategory | "") => {
      const label = t(`qualification.types.${type}`);
      return type === "ticket-caisse" && category
        ? t("qualification.typeWithCategory", { type: label, category: t(`qualification.categories.${category}`) })
        : label;
    };

    const template = (tpl: FolderTemplate, base?: FolderBase) =>
      tpl === "tiers"
        ? {
            label: t("folderTemplates.tiers.label", { context: base }),
            description: t("folderTemplates.tiers.description", { context: base }),
          }
        : { label: t(`folderTemplates.${tpl}.label`), description: t(`folderTemplates.${tpl}.description`) };

    const depositError = (error: DepositError) => {
      switch (error) {
        case "format":
          return t("depositRules.errors.format", { formats });
        case "tooLarge":
          return t("depositRules.errors.tooLarge", { size: bytes(MAX_FILE_BYTES) });
        case "totalLimit":
          return t("depositRules.errors.totalLimit", { size: bytes(MAX_TOTAL_BYTES) });
        default:
          return t(`depositRules.errors.${error}`);
      }
    };

    /** Texte d'aide de la zone de dépôt. */
    const depositHint = t("depositRules.hint", {
      formats: DEPOSIT_FORMATS.map((f) => f.label).join(", "),
      fileSize: bytes(MAX_FILE_BYTES),
      files: MAX_FILES,
      totalSize: bytes(MAX_TOTAL_BYTES),
    });

    return {
      kind,
      documentType,
      sort: (key: SortKey) => t(`sort.${key}`),
      spaceLabel: (space: DocSpace) => t(`spaces.${space}.label`),
      spaceDescription: (space: DocSpace) => t(`spaces.${space}.description`),
      folderBase: (base: FolderBase) => t(`folderBases.${base}`),
      group: (id: "invoices" | "expenses" | "others") => t(`qualification.groups.${id}`),
      ticketCategory: (category: TicketCategory) => t(`qualification.categories.${category}`),
      paymentMethod: (method: PaymentMethod) => t(`qualification.payments.${method}`),
      invoiceKind: (kind: InvoiceKind) => t(`qualification.invoiceKinds.${kind}`),
      depositError,
      depositHint,
      template,
      /** Champ du nom du modèle « tiers » : « Nom du client », « Nom de la banque ou du compte »… */
      tiersNameLabel: (base?: FolderBase) => t("folderTemplates.tiers.nameLabel", { context: base }),
      /** Erreur d'un nom déjà pris dans le dossier. */
      duplicateName: (name: string) => t("names.duplicate", { name: name.trim() }),
      /** Taille (« 1,5 Mo » / « 1.5 MB ») et date d'un élément (« Aujourd’hui, 14:05 ») dans la langue du profil. */
      bytes,
      date: (at: number) => formatDate(at, locale),
    };
  }, [t, locale]);
}
