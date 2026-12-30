"use client";

import { ArrowLeft, CalendarDays, CloudCheck, Eye, Hash, RotateCcw, Save, Sparkles } from "lucide-react";
import Link from "next/link";
import type * as React from "react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Skeleton } from "@casier/ui/components/skeleton";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import {
  commonSections,
  documentTotals,
  type Customer,
  type Emitter,
  type SalesDocument,
  SECTIONS,
  type SectionId,
} from "../domain/sales-document";
import type {} from "../i18n/messages";
import { CustomerBlock } from "./customer-block";
import { DocumentPreview, type PreviewProperty } from "./document-preview";
import { useSaveCompanyLogo } from "../application/use-working-copy";
import { DocSection, GHOST_FIELD, Property } from "./editor-parts";
import { EmitterBlock } from "./emitter-block";
import { LinesBlock } from "./lines-block";
import { LogoField } from "./logo-field";
import { Outline } from "./outline";
import { TotalsBar } from "./totals-bar";

/** Emplacement des conditions : chaque type de document (devis, facture, avoir) fournit les siennes. */
type ConditionsSlot = {
  /** Formulaire, dans la section « Conditions » ; `showErrors` après une tentative de génération. */
  form: (showErrors: boolean) => React.ReactNode;
  complete: boolean;
  /** Rendu des conditions dans l'aperçu. */
  preview: React.ReactNode;
  /** Bas de l'aperçu (bon pour accord du devis, pénalités de retard de la facture…). */
  previewFooter?: React.ReactNode;
};

/**
 * Générateur d'un document de vente, commun aux devis, factures et avoirs. Une feuille centrée « à la Notion » :
 * propriétés en tête, émetteur et client modifiables sur place, lignes éditées dans le tableau, conditions fournies
 * par le module du document, sommaire à droite et totaux collés en bas. Le document est contrôlé (`doc`, `update`) :
 * le module l'enregistre (copie de travail, puis devis ou facture).
 */
export function DocumentEditor<C>({
  doc,
  update,
  companyEmitter,
  heading,
  paperTitle,
  number,
  backHref,
  properties,
  previewProperties,
  conditions,
  generateLabel,
  onSaveDraft,
  onGenerate,
  onRestart,
  readOnly,
  paidCents = 0,
  notice,
  onCustomerChange,
  amountDueLabel,
}: {
  /** `null` pendant le chargement (squelette). */
  doc: SalesDocument<C> | null;
  update: (fn: (doc: SalesDocument<C>) => SalesDocument<C>) => void;
  companyEmitter: Emitter | null;
  /** Titre de la page (« Nouveau devis »). */
  heading: string;
  /** Titre imprimé (« DEVIS »). */
  paperTitle: string;
  /** Numéro définitif ; `null` : brouillon. */
  number: string | null;
  backHref: string;
  /** Propriétés d'en-tête propres au type (validité, échéance…), en `Property` ; fonction : selon `showErrors`. */
  properties?: React.ReactNode | ((showErrors: boolean) => React.ReactNode);
  previewProperties?: PreviewProperty[];
  conditions: ConditionsSlot;
  generateLabel: string;
  onSaveDraft: () => void;
  /** Appelé seulement si toutes les sections sont complètes. */
  onGenerate: () => void;
  onRestart: () => void;
  readOnly?: boolean;
  /** Déjà payé (acompte) : la barre et l'aperçu affichent le « Restant à payer ». */
  paidCents?: number;
  /** Rappel sous les propriétés d'en-tête (ex. : IBAN manquant pour le virement). */
  notice?: React.ReactNode;
  /** Ajuste le document au choix d'un client (conditions préremplies par le module). */
  onCustomerChange?: (doc: SalesDocument<C>, customer: Customer | null) => SalesDocument<C>;
  /** Libellé du montant dû dans l'aperçu (par défaut « Net à payer » ; « Net à rembourser » pour un avoir). */
  amountDueLabel?: string;
}) {
  const { t } = useTranslation(["facturier", "common"]);
  const [showErrors, setShowErrors] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const saveCompanyLogo = useSaveCompanyLogo();

  if (!doc) {
    return (
      <div className="mx-auto grid w-full max-w-[54rem] gap-6 pt-6" aria-busy aria-label={t("editor.loading")}>
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const set = (change: Partial<SalesDocument<C>>) => update((d) => ({ ...d, ...change }));
  const complete: Record<SectionId, boolean> = { ...commonSections(doc), conditions: conditions.complete };
  const totals = documentTotals(doc);

  // Aperçu et génération : seulement quand les quatre sections du sommaire sont complètes.
  const missing = SECTIONS.filter((s) => !complete[s]);
  const ready = missing.length === 0;
  /** « Voir » : affiche les erreurs des sections et descend à la première incomplète. */
  const showMissing = () => {
    setShowErrors(true);
    if (missing[0]) document.getElementById(missing[0])?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const generate = () => {
    if (!ready) return;
    setPreviewOpen(false);
    onGenerate();
  };

  const generateButton = (
    <Button onClick={generate} disabled={readOnly || !ready}>
      <Sparkles /> {generateLabel}
    </Button>
  );

  return (
    <>
      <div className="mx-auto grid w-full max-w-6xl gap-10 pt-6 pb-8 lg:grid-cols-[minmax(0,1fr)_12rem]">
        <article className="mx-auto grid w-full max-w-[54rem] grid-cols-[minmax(0,1fr)] content-start gap-6">
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground -ml-2"
                render={<Link href={backHref} />}
                nativeButton={false}
              >
                <ArrowLeft /> {t("editor.back")}
              </Button>
              <span className="text-muted-foreground ml-auto flex items-center gap-1.5 text-xs">
                <CloudCheck className="size-3.5" /> {t("editor.saved")}
              </span>
              {!readOnly && (
                <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onRestart}>
                  <RotateCcw /> {t("editor.restart")}
                </Button>
              )}
            </div>

            <h1 className="text-3xl font-semibold tracking-tight">{heading}</h1>

            {readOnly && <p className="text-muted-foreground text-sm">{t("editor.readOnly")}</p>}
          </div>

          {/* Le document, comme une feuille posée sur le fond de la page : de ses propriétés à ses conditions. */}
          <div className="bg-card grid grid-cols-[minmax(0,1fr)] content-start gap-10 rounded-2xl border p-5 shadow-sm sm:p-8 lg:p-10">
            <div className="grid gap-5">
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="grid content-start gap-0.5">
                  <Property icon={Hash} label={t("editor.number")}>
                    {number ? (
                      <span className="px-2.5 font-medium">{number}</span>
                    ) : (
                      <span className="flex flex-wrap items-center gap-2 px-2.5">
                        <span className="bg-muted rounded px-1.5 py-0.5 text-xs font-medium">{t("editor.draft")}</span>
                        <span className="text-muted-foreground text-xs">{t("editor.draftHint")}</span>
                      </span>
                    )}
                  </Property>
                  <Property icon={CalendarDays} label={t("editor.issuedOn")} htmlFor="doc-issued-on">
                    <Input
                      id="doc-issued-on"
                      type="date"
                      value={doc.issuedOn}
                      readOnly={readOnly}
                      onChange={(e) => e.target.value && set({ issuedOn: e.target.value })}
                      className={cn(GHOST_FIELD, "h-8 w-fit")}
                    />
                  </Property>
                  {typeof properties === "function" ? properties(showErrors) : properties}
                </div>
                <LogoField
                  logo={doc.emitter.logo}
                  name={doc.emitter.tradeName || doc.emitter.legalName}
                  readOnly={readOnly}
                  onChange={(logo) => {
                    set({ emitter: { ...doc.emitter, logo } });
                    saveCompanyLogo(logo);
                    toast.success(t(logo ? "logo.saved" : "logo.removed"));
                  }}
                />
              </div>
              {notice}
            </div>

            <div className="grid gap-10 sm:grid-cols-2 sm:gap-8">
              <EmitterBlock
                emitter={doc.emitter}
                companyEmitter={companyEmitter}
                onChange={(emitter) => set({ emitter })}
                showErrors={showErrors}
                readOnly={readOnly}
              />
              <CustomerBlock
                customer={doc.customer}
                onChange={(customer) =>
                  update((d) =>
                    onCustomerChange ? onCustomerChange({ ...d, customer }, customer) : { ...d, customer },
                  )
                }
                showErrors={showErrors}
                readOnly={readOnly}
              />
            </div>

            <LinesBlock
              lines={doc.lines}
              onChange={(fn) => update((d) => ({ ...d, lines: fn(d.lines) }))}
              vatFranchise={doc.emitter.vatFranchise}
              showErrors={showErrors}
              readOnly={readOnly}
            />

            <DocSection
              id="conditions"
              title={t("sections.conditions")}
              complete={conditions.complete}
              showStatus={showErrors}
            >
              {conditions.form(showErrors)}
            </DocSection>
          </div>
        </article>

        <aside className="hidden lg:block">
          <Outline complete={complete} />
        </aside>
      </div>

      <TotalsBar
        totals={totals}
        globalDiscount={doc.globalDiscount}
        onGlobalDiscount={(globalDiscount) => set({ globalDiscount })}
        paidCents={paidCents}
        readOnly={readOnly}
      >
        {!ready && (
          <button
            type="button"
            onClick={showMissing}
            className="text-muted-foreground hover:text-foreground mr-1 max-w-80 truncate text-left text-xs underline-offset-2 hover:underline"
          >
            <span className="sm:hidden">{t("editor.missingCount", { count: missing.length })}</span>
            <span className="hidden sm:inline">
              {t("editor.missing", { sections: missing.map((m) => t(`sections.${m}`)).join(", ") })}
            </span>
          </button>
        )}
        <Button
          variant="ghost"
          onClick={() => setPreviewOpen(true)}
          disabled={!ready}
          aria-label={t("actions.preview")}
        >
          <Eye /> <span className="hidden sm:inline">{t("actions.preview")}</span>
        </Button>
        {!readOnly && (
          <Button variant="outline" onClick={onSaveDraft} aria-label={t("actions.saveDraft")}>
            <Save /> <span className="hidden sm:inline">{t("actions.saveDraft")}</span>
          </Button>
        )}
        {generateButton}
      </TotalsBar>

      <DocumentPreview
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        doc={doc}
        title={paperTitle}
        number={number}
        properties={previewProperties}
        conditions={conditions.preview}
        footer={conditions.previewFooter}
        paidCents={paidCents}
        amountDueLabel={amountDueLabel}
        actions={!readOnly && generateButton}
      />
    </>
  );
}
