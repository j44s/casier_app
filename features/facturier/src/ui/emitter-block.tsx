"use client";

import { Pencil, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { Switch } from "@casier/ui/components/switch";
import { EditSheet, TextField } from "@casier/ui/custom/edit-sheet";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import {
  EMITTER_REQUIRED,
  EMITTER_SWITCHES,
  type Emitter,
  type EmitterTextField,
  emitterMissing,
} from "../domain/sales-document";
import type {} from "../i18n/messages";
import { DocSection } from "./editor-parts";

/** Champs du formulaire, par groupe. */
const GROUPS = [
  { id: "identity", fields: ["siret", "legalForm", "legalName", "tradeName"] },
  { id: "contact", fields: ["address", "address2", "postalCode", "city", "country", "email", "phone"] },
  { id: "tax", fields: ["vatNumber", "naf"] },
  { id: "bank", fields: ["iban", "bic"] },
] as const satisfies readonly { id: string; fields: readonly EmitterTextField[] }[];

const WIDE = new Set<EmitterTextField>(["legalName", "tradeName", "address", "address2"]);

const OPEN_EVENT = "casier:facturier-open-emitter";

/** Fait défiler jusqu'à l'émetteur et ouvre son formulaire (ex. : « Compléter l'émetteur » des conditions). */
export function openEmitter() {
  document.getElementById("emitter")?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Émetteur du document : résumé cliquable ; « Modifier » ouvre le formulaire dans un panneau latéral, comme le client,
 * sur une copie de l'émetteur (« Appliquer » la reporte dans le document, « Annuler » la jette). Les modifications
 * restent dans le document ; « Reprendre la fiche » recopie la fiche de l'entreprise dans le formulaire.
 */
export function EmitterBlock({
  emitter,
  companyEmitter,
  onChange,
  showErrors,
  readOnly,
}: {
  emitter: Emitter;
  companyEmitter: Emitter | null;
  onChange: (emitter: Emitter) => void;
  showErrors: boolean;
  readOnly?: boolean;
}) {
  const { t } = useTranslation(["facturier", "common"]);
  /** Copie en cours de modification ; `null` : panneau fermé. */
  const [draft, setDraft] = useState<Emitter | null>(null);
  /** Erreurs affichées dans le panneau, après une tentative d'application. */
  const [checked, setChecked] = useState(false);
  const edit = () => {
    setDraft(emitter);
    setChecked(false);
  };
  useEffect(() => {
    const show = () => {
      setDraft(emitter);
      setChecked(true);
    };
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, [emitter]);
  const missing = new Set(emitterMissing(emitter));
  const draftMissing = new Set(draft ? emitterMissing(draft) : []);
  const set = <K extends keyof Emitter>(key: K, value: Emitter[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));
  const apply = () => {
    if (!draft) return;
    if (draftMissing.size > 0) {
      setChecked(true);
      return false;
    }
    onChange(draft);
    toast.success(t("emitter.applied"), { id: "facturier-emitter" });
  };
  const place = [emitter.postalCode, emitter.city].filter(Boolean).join(" ");

  return (
    <DocSection
      id="emitter"
      title={t("sections.emitter")}
      complete={missing.size === 0}
      showStatus={showErrors}
      action={
        !readOnly && (
          <Button variant="ghost" size="sm" onClick={edit}>
            <Pencil /> {t("emitter.edit")}
          </Button>
        )
      }
    >
      <button
        type="button"
        disabled={readOnly}
        aria-haspopup="dialog"
        onClick={edit}
        className="hover:bg-muted/50 -mx-3 grid gap-0.5 rounded-lg px-3 py-2 text-left text-sm transition-colors disabled:hover:bg-transparent"
      >
        <span className="font-medium">
          {emitter.tradeName || emitter.legalName || <Missing label={t("emitter.fields.legalName")} />}
          {emitter.legalForm && <span className="text-muted-foreground font-normal"> · {emitter.legalForm}</span>}
        </span>
        <span className="text-muted-foreground">
          {[emitter.address, emitter.address2, place].filter(Boolean).join(", ") || (
            <Missing label={t("emitter.fields.address")} />
          )}
        </span>
        <span className="text-muted-foreground flex flex-wrap gap-x-3">
          {emitter.siret ? t("emitter.siret", { siret: emitter.siret }) : <Missing label="SIRET" />}
          {emitter.vatNumber && <span>{t("emitter.vat", { vat: emitter.vatNumber })}</span>}
          {emitter.email && <span>{emitter.email}</span>}
        </span>
      </button>

      <EditSheet
        open={draft !== null && !readOnly}
        onClose={() => setDraft(null)}
        title={t("emitter.title")}
        description={t("emitter.hint")}
        submitLabel={t("emitter.apply")}
        onSubmit={apply}
        footerStart={
          companyEmitter && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setDraft(companyEmitter)}>
              <RotateCcw /> {t("emitter.reset")}
            </Button>
          )
        }
      >
        {draft &&
          GROUPS.map((group) => (
            <fieldset key={group.id} className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-3 text-sm font-medium">{t(`emitter.groups.${group.id}`)}</legend>
              {group.fields.map((field: EmitterTextField) => (
                <TextField
                  key={field}
                  label={t(`emitter.fields.${field}`)}
                  value={draft[field]}
                  onChange={(e) => set(field, e.target.value)}
                  required={EMITTER_REQUIRED.includes(field)}
                  error={checked && draftMissing.has(field) ? t("emitter.required") : undefined}
                  hint={field === "vatNumber" || field === "iban" ? t(`emitter.hints.${field}`) : undefined}
                  className={cn(WIDE.has(field) && "sm:col-span-2")}
                />
              ))}
            </fieldset>
          ))}
        {draft && (
          <div className="grid gap-3">
            {EMITTER_SWITCHES.map((key) => (
              <label key={key} className="flex items-start justify-between gap-4 text-sm">
                <span className="grid gap-0.5">
                  <span className="font-medium">{t(`emitter.fields.${key}`)}</span>
                  {key === "vatFranchise" && (
                    <span className="text-muted-foreground text-xs">{t("emitter.hints.vatFranchise")}</span>
                  )}
                </span>
                <Switch checked={draft[key]} onCheckedChange={(v) => set(key, v)} />
              </label>
            ))}
          </div>
        )}
      </EditSheet>
    </DocSection>
  );
}

function Missing({ label }: { label: string }) {
  const { t } = useTranslation(["facturier"]);
  return (
    <span className="text-amber-700 dark:text-amber-400">
      {label} · {t("emitter.required").toLowerCase()}
    </span>
  );
}
