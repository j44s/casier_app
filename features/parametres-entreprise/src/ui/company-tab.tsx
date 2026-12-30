"use client";

import { BadgeCheck, Building2, Info, Landmark, MapPin, Receipt, Scale, ShieldOff, Wand2 } from "lucide-react";
import type * as React from "react";
import { useState } from "react";
import { toast } from "sonner";

import { amountError, formatEuros, parseAmount } from "@casier/core/amount";
import type { Locale } from "@casier/core/i18n";
import { formatSiret } from "@casier/core/format";
import { formatIban, isValidIban, maskIban } from "@casier/core/iban";
import {
  isBic,
  isFrenchPhone,
  isFrenchPostalCode,
  isFrenchVat,
  isNafCode,
  isValidEmail,
} from "@casier/core/validation";
import { Card } from "@casier/ui/components/card";
import { Initials } from "@casier/ui/components/initials";
import { Progress } from "@casier/ui/components/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { CopyButton } from "@casier/ui/custom/copy-button";
import { AmountField, EditSheet, InfoGrid, InfoItem, TextField } from "@casier/ui/custom/edit-sheet";
import { SectionCard } from "@casier/ui/custom/section-card";
import { Segmented } from "@casier/ui/custom/segmented";
import { StatusBadge } from "@casier/ui/custom/status-badge";
import { SwitchField } from "@casier/ui/custom/switch-field";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { CATEGORIES, type CompanyInfo, LEGAL_FORMS } from "../domain/company";
import { missingFields, type RequiredField, vatFromSiret } from "../domain/validation";
import { Note, YesNo } from "./parts";

type SectionId = "identite" | "contact" | "fiscal" | "banque" | "statut";
type Errors = Partial<Record<RequiredField | "vatNumber" | "iban" | "bic" | "capital", true>>;

/** Section où se corrige chaque champ manquant (pour les raccourcis « À compléter »). */
const SECTION_OF: Record<RequiredField, SectionId> = {
  tradeName: "identite",
  address: "contact",
  postalCode: "contact",
  city: "contact",
  email: "contact",
  phone: "contact",
  naf: "fiscal",
  rcs: "statut",
  rmNumber: "statut",
  rmDepartment: "statut",
  insurance: "statut",
};

/** Erreur d'un champ : identifiant traduit par l'interface (`company.errors.<champ>`). */
type ErrorKey = keyof Errors;

/** Champs invalides de la section (les messages sont traduits à l'affichage). */
function validate(section: SectionId, d: CompanyInfo): ErrorKey[] {
  const e: ErrorKey[] = [];
  if (section === "identite" && !d.tradeName.trim()) e.push("tradeName");
  if (section === "contact") {
    if (!d.address.trim()) e.push("address");
    if (!isFrenchPostalCode(d.postalCode)) e.push("postalCode");
    if (!d.city.trim()) e.push("city");
    if (!isValidEmail(d.email.trim())) e.push("email");
    if (!isFrenchPhone(d.phone)) e.push("phone");
  }
  if (section === "fiscal") {
    if (d.vatNumber.trim() && !isFrenchVat(d.vatNumber)) e.push("vatNumber");
    if (!isNafCode(d.naf)) e.push("naf");
  }
  if (section === "banque") {
    if (d.iban.trim() && !isValidIban(d.iban)) e.push("iban");
    if (d.bic.trim() && !isBic(d.bic)) e.push("bic");
  }
  if (section === "statut") {
    if (!d.capitalNotApplicable && amountError(d.capital)) e.push("capital");
    if (d.category === "commercant" && !d.rcs.trim()) e.push("rcs");
    if (d.category === "artisan") {
      if (!d.rmNumber.trim()) e.push("rmNumber");
      if (!/^(\d{2}|2A|2B|97\d)$/i.test(d.rmDepartment.trim())) e.push("rmDepartment");
      if (!d.insurance.trim()) e.push("insurance");
    }
  }
  return e;
}

/** Montant saisi (« 1000,00 ») → « 1 000,00 € » ; vide ou illisible → « ». */
const euros = (v: string, locale: Locale) => {
  const n = parseAmount(v);
  return n === undefined || Number.isNaN(n) ? "" : formatEuros(n, locale);
};

/** Fiche de l'entreprise : résumé et complétude, puis une carte par section, modifiée dans un panneau latéral. */
export function CompanyTab({
  info,
  canEdit,
  onSave,
}: {
  info: CompanyInfo;
  canEdit: boolean;
  onSave: (info: CompanyInfo) => void;
}) {
  const { t } = useTranslation(["parametres-entreprise", "common"]);
  const locale = useLocale();
  const [editing, setEditing] = useState<SectionId | null>(null);
  const [draft, setDraft] = useState<CompanyInfo>(info);
  const [errors, setErrors] = useState<Errors>({});
  const missing = missingFields(info);
  const total = 11 + (info.category === "artisan" ? 3 : info.category === "commercant" ? 1 : 0);
  const completion = Math.round(((total - missing.length) / total) * 100);

  const open = (section: SectionId) => {
    setDraft(info);
    setErrors({});
    setEditing(section);
  };
  const edit = canEdit ? open : undefined;
  const set = <K extends keyof CompanyInfo>(key: K, value: CompanyInfo[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const field = (key: keyof CompanyInfo & string) => ({
    value: String(draft[key] ?? ""),
    error: errors[key as ErrorKey] ? t(`company.errors.${key as ErrorKey}`) : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value as never),
  });

  const submit = () => {
    if (!editing) return;
    const invalid = validate(editing, draft);
    if (invalid.length) {
      setErrors(Object.fromEntries(invalid.map((k) => [k, true])));
      return false;
    }
    onSave({
      ...draft,
      iban: draft.iban.trim() ? formatIban(draft.iban) : "",
      naf: draft.naf.trim().toUpperCase(),
      vatNumber: draft.vatNumber.replace(/\s/g, "").toUpperCase(),
      bic: draft.bic.replace(/\s/g, "").toUpperCase(),
    });
    toast.success(t("company.saved", { section: t(`company.sections.${editing}.title`) }));
  };

  return (
    <div className="grid gap-6">
      {/* ---------- résumé ---------- */}
      <Card className="gap-5 px-5 py-5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <Initials name={info.tradeName || info.legalName} className="size-14 rounded-xl text-lg ring-0" />
          <div className="grid min-w-0 gap-1">
            <h2 className="truncate text-xl font-semibold">{info.tradeName || info.legalName}</h2>
            <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm sm:[&>span+span]:before:mr-2 sm:[&>span+span]:before:content-['·']">
              <span>{info.legalForm}</span>
              <span className="flex items-center">
                {t("company.siret", { siret: formatSiret(info.siret) })}
                <CopyButton value={info.siret} label={t("parts.copyLabel", { label: t("company.copySiret") })} />
              </span>
              <span>{info.city}</span>
            </p>
            <StatusBadge
              tone={info.approvedPlatform ? "success" : "neutral"}
              icon={info.approvedPlatform ? BadgeCheck : ShieldOff}
            >
              {t("company.approvedPlatform", { context: info.approvedPlatform ? "on" : "off" })}
            </StatusBadge>
          </div>
        </div>
        <div className="grid gap-2 lg:w-96">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium">{t("company.completion", { percent: completion })}</span>
            <span className="text-muted-foreground text-xs">
              {missing.length ? t("company.missing", { count: missing.length }) : t("company.allFilled")}
            </span>
          </div>
          <Progress value={completion} />
          {missing.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {missing.map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => open(SECTION_OF[m])}
                  className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 hover:bg-amber-500/25 disabled:cursor-default dark:text-amber-400"
                >
                  {t(`fields.${m}`)}
                </button>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* ---------- sections ---------- */}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <SectionCard
          icon={Building2}
          title={t("company.sections.identite.title")}
          description={t("company.sections.identite.description")}
          onEdit={edit && (() => edit("identite"))}
        >
          <InfoGrid>
            <InfoItem label={t("fields.legalName")} value={info.legalName} />
            <InfoItem label={t("fields.tradeName")} value={info.tradeName} required />
            <InfoItem label={t("fields.legalForm")} value={info.legalForm} />
            <InfoItem label={t("fields.siret")} value={formatSiret(info.siret)} />
          </InfoGrid>
        </SectionCard>

        <SectionCard
          icon={MapPin}
          title={t("company.sections.contact.title")}
          description={t("company.sections.contact.description")}
          onEdit={edit && (() => edit("contact"))}
        >
          <InfoGrid>
            <InfoItem
              label={t("fields.address")}
              wide
              required
              value={
                info.address
                  ? [info.address, info.address2, `${info.postalCode} ${info.city}`, info.country]
                      .filter(Boolean)
                      .join(", ")
                  : ""
              }
            />
            <InfoItem label={t("fields.email")} value={info.email} required />
            <InfoItem label={t("fields.phone")} value={info.phone} required />
          </InfoGrid>
        </SectionCard>

        <SectionCard
          icon={Receipt}
          title={t("company.sections.fiscal.title")}
          description={t("company.sections.fiscal.description")}
          onEdit={edit && (() => edit("fiscal"))}
        >
          <InfoGrid>
            <InfoItem label={t("fields.vatNumber")} value={info.vatNumber} />
            <InfoItem label={t("fields.naf")} value={info.naf} required />
            <InfoItem label={t("fields.vatFranchise")} value={<YesNo on={info.vatFranchise} />} />
            <InfoItem label={t("fields.vatOnDebits")} value={<YesNo on={info.vatOnDebits} />} />
            <InfoItem label={t("fields.approvedAssociation")} value={<YesNo on={info.approvedAssociation} />} />
            <InfoItem label={t("fields.deee")} value={<YesNo on={info.deee} />} />
          </InfoGrid>
        </SectionCard>

        <SectionCard
          icon={Landmark}
          title={t("company.sections.banque.title")}
          description={t("company.sections.banque.description")}
          onEdit={edit && (() => edit("banque"))}
        >
          <InfoGrid>
            <InfoItem label={t("fields.iban")} value={maskIban(info.iban)} />
            <InfoItem label={t("fields.bic")} value={info.bic} />
          </InfoGrid>
        </SectionCard>

        <SectionCard
          icon={Scale}
          title={t("company.sections.statut.title")}
          description={t("company.sections.statut.description")}
          onEdit={edit && (() => edit("statut"))}
          className="xl:col-span-2"
        >
          <InfoGrid className="lg:grid-cols-4">
            <InfoItem
              label={t("fields.capital")}
              value={info.capitalNotApplicable ? t("company.notApplicable") : euros(info.capital, locale)}
            />
            <InfoItem label={t("fields.category")} value={t(`categories.${info.category}`)} />
            {info.category === "commercant" && <InfoItem label={t("fields.rcs")} value={info.rcs} required />}
            {info.category === "artisan" && (
              <>
                <InfoItem label={t("fields.rmNumberShort")} value={info.rmNumber} required />
                <InfoItem label={t("fields.rmDepartment")} value={info.rmDepartment} required />
                <InfoItem label={t("fields.insurance")} value={info.insurance} required wide />
              </>
            )}
            {info.category === "autre" && <InfoItem label={t("fields.registry")} value={t("company.inRne")} wide />}
          </InfoGrid>
        </SectionCard>
      </div>

      {/* ---------- panneaux de modification ---------- */}
      <EditSheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? t(`company.sections.${editing}.title`) : ""}
        description={editing ? t(`company.sheets.${editing}`) : ""}
        onSubmit={submit}
      >
        {editing === "identite" && (
          <>
            <TextField
              label={t("fields.legalName")}
              value={draft.legalName}
              disabled
              hint={t("company.form.fromRegistry", { context: "f" })}
            />
            <TextField label={t("fields.tradeName")} required {...field("tradeName")} />
            <div className="grid gap-1.5">
              <span className="text-sm font-medium">{t("fields.legalForm")}</span>
              <Select
                items={LEGAL_FORMS.map((f) => ({ value: f, label: f }))}
                value={draft.legalForm}
                onValueChange={(v) => v && set("legalForm", v)}
              >
                <SelectTrigger className="w-full" aria-label={t("fields.legalForm")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {LEGAL_FORMS.map((f) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <TextField
              label={t("fields.siret")}
              value={formatSiret(draft.siret)}
              disabled
              hint={t("company.form.fromRegistry", { context: "m" })}
            />
          </>
        )}

        {editing === "contact" && (
          <>
            <TextField label={t("fields.address")} required autoComplete="street-address" {...field("address")} />
            <TextField label={t("fields.address2")} {...field("address2")} />
            <div className="grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
              <TextField
                label={t("fields.postalCode")}
                required
                inputMode="numeric"
                maxLength={5}
                {...field("postalCode")}
              />
              <TextField label={t("fields.city")} required {...field("city")} />
            </div>
            <TextField label={t("fields.country")} value={draft.country} disabled />
            <TextField label={t("fields.email")} required type="email" {...field("email")} />
            <TextField label={t("fields.phone")} required type="tel" {...field("phone")} />
          </>
        )}

        {editing === "fiscal" && (
          <>
            <TextField
              label={t("fields.vatNumber")}
              {...field("vatNumber")}
              hint={
                <button
                  type="button"
                  className="text-primary inline-flex items-center gap-1 hover:underline"
                  onClick={() => set("vatNumber", vatFromSiret(draft.siret))}
                >
                  <Wand2 className="size-3" /> {t("company.form.vatFromSiret")}
                </button>
              }
            />
            <TextField label={t("fields.naf")} required placeholder="47.11B" {...field("naf")} />
            <div className="grid gap-4 rounded-lg border p-4">
              <SwitchField
                label={t("fields.vatFranchise")}
                description={t("company.form.vatFranchiseHint")}
                checked={draft.vatFranchise}
                onCheckedChange={(v) => set("vatFranchise", v)}
              />
              <SwitchField
                label={t("company.form.vatOnDebits")}
                description={t("company.form.vatOnDebitsHint")}
                checked={draft.vatOnDebits}
                onCheckedChange={(v) => set("vatOnDebits", v)}
              />
              <SwitchField
                label={t("fields.approvedAssociation")}
                checked={draft.approvedAssociation}
                onCheckedChange={(v) => set("approvedAssociation", v)}
              />
              <SwitchField
                label={t("fields.deee")}
                description={t("company.form.deeeHint")}
                checked={draft.deee}
                onCheckedChange={(v) => set("deee", v)}
              />
            </div>
          </>
        )}

        {editing === "banque" && (
          <>
            <TextField
              label={t("fields.iban")}
              placeholder="FR76 3000 6000 0112 3456 7890 189"
              autoComplete="off"
              {...field("iban")}
            />
            <TextField label={t("fields.bic")} placeholder="BNPAFRPPXXX" {...field("bic")} />
            <Note icon={Info}>{t("company.form.bankNote")}</Note>
          </>
        )}

        {editing === "statut" && (
          <>
            <div className="grid gap-3">
              <AmountField
                label={t("fields.capital")}
                disabled={draft.capitalNotApplicable}
                value={draft.capital}
                onValueChange={(v) => set("capital", v)}
                error={errors.capital ? t("company.errors.capital") : undefined}
              />
              <SwitchField
                label={t("company.form.capitalNotApplicable")}
                checked={draft.capitalNotApplicable}
                onCheckedChange={(v) => set("capitalNotApplicable", v)}
              />
            </div>
            <div className="grid gap-2">
              <span className="text-sm font-medium">{t("fields.category")}</span>
              <Segmented
                label={t("fields.category")}
                value={draft.category}
                options={CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }))}
                onChange={(v) => set("category", v)}
              />
            </div>
            {draft.category === "commercant" && <TextField label={t("fields.rcs")} required {...field("rcs")} />}
            {draft.category === "artisan" && (
              <>
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
                  <TextField label={t("fields.rmNumber")} required {...field("rmNumber")} />
                  <TextField
                    label={t("company.form.department")}
                    required
                    placeholder="35"
                    {...field("rmDepartment")}
                  />
                </div>
                <TextField label={t("company.form.insurance")} required {...field("insurance")} />
              </>
            )}
            {draft.category === "autre" && (
              <Note icon={Info}>
                <p className="font-medium">{t("company.form.otherConfirm")}</p>
                <p className="text-muted-foreground text-xs">{t("company.form.otherRne")}</p>
              </Note>
            )}
          </>
        )}
      </EditSheet>
    </div>
  );
}
