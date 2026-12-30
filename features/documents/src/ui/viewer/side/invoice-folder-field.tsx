"use client";

import { Plus } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { toast } from "sonner";

import { useServices } from "@casier/account/lib/access-store";
import { useTiers } from "@casier/tiers/application/use-tiers";
import type { TierRole } from "@casier/tiers/domain/tier";
import { TierFormSheet } from "@casier/tiers/ui/tier-sheets";
import { Button } from "@casier/ui/components/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useInvoiceFolders } from "../../../application/use-qualification";
import type { Item } from "../../../domain/item";
import type { DraftError, QualificationDraft } from "../../../domain/qualification";
import { Field, type SetQualificationField } from "./qualification-fields";

type InvoiceFolderFieldProps = {
  item: Item;
  draft: QualificationDraft;
  set: SetQualificationField;
  error?: DraftError;
};

/**
 * « Dossier concerné » d'une facture : sélectionne un vrai tiers (`@casier/tiers`), crée son dossier lié à la demande
 * si absent, ou permet de créer une nouvelle fiche tiers complète (puis son dossier).
 */
export function InvoiceFolderField({ item, draft, set, error }: InvoiceFolderFieldProps) {
  const { t } = useTranslation(["documents", "common"]);
  const id = useId();
  const { base, folders, canCreate: hasRoot, ensureTierFolder } = useInvoiceFolders(item, draft.type);
  const tierRole: TierRole = base === "fournisseur" ? "fournisseur" : "client";
  const { tiers, allTiers, add } = useTiers(tierRole);
  const { can } = useServices();
  const [canCreateTierService, canCreateDocument] = can([
    [tierRole === "client" ? "ventes" : "achats", "create"],
    ["documents", "create"],
  ]);
  const canCreateTier = canCreateTierService && hasRoot && canCreateDocument;
  const [formKey, setFormKey] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedFolder = folders.find((f) => f.id === draft.folderId);
  const matchedTier = selectedFolder
    ? tiers.find(
        (x) =>
          x.id === selectedFolder.tierId ||
          (!selectedFolder.tierId &&
            x.name.trim().toLocaleLowerCase("fr") === selectedFolder.name.trim().toLocaleLowerCase("fr")),
      )
    : undefined;
  const legacyFolder = selectedFolder && !matchedTier ? selectedFolder : undefined;

  const options = useMemo(() => {
    const entries: { value: string; label: string }[] = tiers.map((x) => ({ value: `tier:${x.id}`, label: x.name }));
    if (legacyFolder) entries.unshift({ value: `folder:${legacyFolder.id}`, label: legacyFolder.name });
    return entries;
  }, [tiers, legacyFolder]);
  const optionLabels = useMemo(() => Object.fromEntries(options.map((o) => [o.value, o.label])), [options]);
  const currentValue = matchedTier ? `tier:${matchedTier.id}` : legacyFolder ? `folder:${legacyFolder.id}` : null;

  const pick = async (value: string | null) => {
    if (!value) {
      set("folderId", "");
      return;
    }
    if (value.startsWith("folder:")) {
      set("folderId", value.slice("folder:".length));
      return;
    }
    const tier = tiers.find((x) => `tier:${x.id}` === value);
    if (!tier) return;
    setBusy(true);
    try {
      const folder = await ensureTierFolder(tier);
      if (folder) set("folderId", folder.id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Field id={id} label={t("fields.folder")} required error={error}>
      <Select
        items={optionLabels}
        value={currentValue}
        disabled={busy}
        onValueChange={(v) => void pick(v as string | null)}
      >
        <SelectTrigger id={id} className="w-full" aria-invalid={Boolean(error)}>
          <SelectValue
            placeholder={
              options.length
                ? t("qualification.form.selectFolder", { context: base })
                : t("qualification.form.noFolder", { context: base })
            }
          />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {canCreateTier && (
        <Button variant="link" size="sm" className="justify-self-start px-0" onClick={() => setFormKey(Date.now())}>
          <Plus /> {t("qualification.form.createFolder", { context: base })}
        </Button>
      )}
      {formKey !== null && (
        <TierFormSheet
          key={formKey}
          open
          defaultRole={tierRole}
          existing={allTiers}
          onClose={() => setFormKey(null)}
          onSave={async (tierDraft) => {
            try {
              const tier = await add(tierDraft);
              const folder = await ensureTierFolder(tier);
              if (folder) set("folderId", folder.id);
            } catch (err) {
              toast.error((err as Error).message);
              return false;
            }
          }}
        />
      )}
    </Field>
  );
}
