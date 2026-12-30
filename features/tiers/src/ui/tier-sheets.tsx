"use client";

import { Info, Search } from "lucide-react";
import { useState } from "react";

import { formatSiret } from "@casier/core/format";
import { foldText } from "@casier/core/text";
import { Badge } from "@casier/ui/components/badge";
import { Checkbox } from "@casier/ui/components/checkbox";
import { Input } from "@casier/ui/components/input";
import { EditSheet, SelectField, TextField } from "@casier/ui/custom/edit-sheet";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { type DirectoryEntry, TIER_DIRECTORY } from "../domain/directory";
import {
  EMPTY_TIER,
  nextTierNumber,
  PAYMENT_MEANS,
  PAYMENT_TERMS,
  PAYMENT_TERMS_DAYS,
  supportsSiret,
  type Tier,
  TIER_KINDS,
  TIER_ROLES,
  type TierDraft,
  type TierField,
  type TierKind,
  type TierRole,
  toDraft,
  validateTier,
} from "../domain/tier";
// Types des textes de ce paquet, pour les écrans qui l'affichent.
import type {} from "../i18n/messages";

const LEGAL_FORMS = ["EI", "EIRL", "EURL", "SARL", "SAS", "SASU", "SA", "SCEA", "GAEC", "SCI"] as const;

/**
 * Création (`tier` absent) ou modification d'un tiers. Monté avec une `key` par ouverture : la copie de travail
 * repart de la fiche (ou d'un brouillon vide pré-coché avec `defaultRole`).
 */
export function TierFormSheet({
  open,
  tier,
  defaultRole = "client",
  initialName,
  existing = [],
  onClose,
  onSave,
}: {
  open: boolean;
  tier?: Tier;
  defaultRole?: TierRole;
  /** Nom prérempli à la création (ex. depuis un dossier de Documents non encore lié). */
  initialName?: string;
  /** Tiers existants (pour proposer le prochain numéro libre à la création). */
  existing?: readonly Tier[];
  onClose: () => void;
  onSave: (draft: TierDraft) => void | boolean | Promise<void | boolean>;
}) {
  const { t } = useTranslation(["tiers", "common"]);
  const [draft, setDraft] = useState<TierDraft>(() => {
    if (tier) return toDraft(tier);
    const empty = EMPTY_TIER(defaultRole);
    return {
      ...empty,
      name: initialName ?? "",
      customerNumber: defaultRole === "client" ? nextTierNumber(existing, "client") : "",
      supplierNumber: defaultRole === "fournisseur" ? nextTierNumber(existing, "fournisseur") : "",
    };
  });
  const [directoryQuery, setDirectoryQuery] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateTier(draft) : {};

  const toggleRole = (role: TierRole, checked: boolean) => {
    setDraft((d) => {
      const roles = checked ? [...new Set([...d.roles, role])] : d.roles.filter((r) => r !== role);
      return {
        ...d,
        roles,
        customerNumber:
          role === "client" && checked && !d.customerNumber ? nextTierNumber(existing, "client") : d.customerNumber,
        supplierNumber:
          role === "fournisseur" && checked && !d.supplierNumber
            ? nextTierNumber(existing, "fournisseur")
            : d.supplierNumber,
      };
    });
  };

  const applyDirectory = (entry: DirectoryEntry) => {
    setDraft((d) => ({
      ...d,
      kind: "entreprise-francaise",
      name: entry.name,
      siret: entry.siret,
      address: entry.address,
      postalCode: entry.postalCode,
      city: entry.city,
      vatNumber: entry.vatNumber,
      legalForm: entry.legalForm,
    }));
    setDirectoryQuery("");
  };

  const matches = directoryQuery.trim()
    ? TIER_DIRECTORY.filter((entry) => {
        const q = foldText(directoryQuery.trim());
        return foldText(`${entry.name} ${entry.city} ${entry.siret}`).includes(q);
      })
    : [];

  const field = (name: Exclude<TierField, "roles" | "kind" | "legalForm" | "paymentMeans" | "paymentTerms">) => ({
    label: t(`fields.${name}`),
    value: draft[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDraft((d) => ({ ...d, [name]: e.target.value })),
    error: errors[name] && t(`errors.${errors[name]}`),
  });

  const choice = <K extends "kind" | "legalForm" | "paymentMeans" | "paymentTerms">(
    name: K,
    values: readonly NonNullable<Exclude<TierDraft[K], "">>[],
  ) => ({
    label: t(`fields.${name}` as "fields.kind"),
    value: draft[name],
    options: values.map((value) => ({
      value,
      label: t(
        (name === "kind"
          ? `kinds.${value}`
          : name === "legalForm"
            ? `legalForms.${value}`
            : `${name}.${value}`) as "kinds.particulier",
      ),
    })),
    onChange: (value: string) => setDraft((d) => ({ ...d, [name]: name === "kind" ? (value as TierKind) : value })),
    placeholder: t("sheet.choose"),
  });

  const days = draft.paymentTerms ? PAYMENT_TERMS_DAYS[draft.paymentTerms] : null;

  return (
    <EditSheet
      open={open}
      onClose={onClose}
      title={tier ? t("sheet.editTitle", { context: defaultRole }) : t("sheet.createTitle", { context: defaultRole })}
      submitLabel={tier ? undefined : t("common:actions.create")}
      onSubmit={async () => {
        setSubmitted(true);
        if (Object.keys(validateTier(draft)).length) return false;
        const result = await onSave(draft);
        return result;
      }}
    >
      {tier ? (
        <div className="grid gap-1.5">
          <span className="text-sm font-medium">{t("fields.roles")}</span>
          <div className="flex flex-wrap gap-1.5">
            {tier.roles.map((r) => (
              <Badge key={r} variant="secondary">
                {t(`roles.${r}`)}
              </Badge>
            ))}
          </div>
        </div>
      ) : (
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">{t("fields.roles")}</legend>
          <div className="flex flex-wrap gap-4">
            {TIER_ROLES.map((r) => {
              const checked = draft.roles.includes(r);
              return (
                <label key={r} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={checked} onCheckedChange={(v) => toggleRole(r, Boolean(v))} />
                  <span>{t(`roles.${r}`)}</span>
                </label>
              );
            })}
          </div>
          <p className="text-muted-foreground text-xs">{t("hints.roles")}</p>
          {errors.roles && <p className="text-destructive text-xs">{t(`errors.${errors.roles}`)}</p>}
        </fieldset>
      )}

      <SelectField {...choice("kind", TIER_KINDS)} />

      {!tier && draft.kind === "entreprise-francaise" && (
        <div className="bg-muted/40 grid gap-2 rounded-lg border p-3">
          <div className="flex items-center gap-2 text-xs font-medium">
            <Info className="text-muted-foreground size-3.5 shrink-0" />
            <span>{t("sheet.directoryTitle")}</span>
          </div>
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              value={directoryQuery}
              onChange={(e) => setDirectoryQuery(e.target.value)}
              placeholder={t("sheet.directoryPlaceholder")}
              className="bg-background pl-8"
            />
          </div>
          {matches.length > 0 && (
            <ul className="bg-background max-h-40 divide-y overflow-y-auto rounded-md border">
              {matches.map((entry) => (
                <li key={`${entry.name}-${entry.siret}`}>
                  <button
                    type="button"
                    onClick={() => applyDirectory(entry)}
                    className="hover:bg-accent flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs"
                  >
                    <span className="truncate font-medium">{entry.name}</span>
                    <span className="text-muted-foreground shrink-0 tabular-nums">
                      {[entry.city, formatSiret(entry.siret)].filter(Boolean).join(" · ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <TextField required autoComplete="organization" {...field("name")} />

      <div className="grid gap-5 sm:grid-cols-2">
        {supportsSiret(draft.kind) && <TextField inputMode="numeric" hint={t("hints.siret")} {...field("siret")} />}
        {draft.kind === "entreprise-francaise" && <SelectField {...choice("legalForm", LEGAL_FORMS)} />}
        {draft.roles.includes("client") && (
          <>
            <TextField {...field("customerNumber")} />
            <TextField hint={t("hints.addressingId")} {...field("addressingId")} />
          </>
        )}
        {draft.roles.includes("fournisseur") && <TextField {...field("supplierNumber")} />}
      </div>

      <TextField autoComplete="street-address" {...field("address")} />
      <div className="grid gap-5 sm:grid-cols-[10rem_1fr]">
        <TextField autoComplete="postal-code" {...field("postalCode")} />
        <TextField autoComplete="address-level2" {...field("city")} />
      </div>
      {draft.kind === "entreprise-etrangere" && <TextField autoComplete="country-name" {...field("country")} />}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField {...field("vatNumber")} />
        <SelectField {...choice("paymentMeans", PAYMENT_MEANS)} />
        <SelectField
          {...choice("paymentTerms", PAYMENT_TERMS)}
          hint={days !== null && days > 0 ? t("sheet.paymentTermsHint", { count: days }) : undefined}
        />
        <TextField {...field("iban")} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField autoComplete="name" {...field("contact")} />
        <TextField type="email" autoComplete="email" {...field("email")} />
      </div>
    </EditSheet>
  );
}
