"use client";

import { FileText, FolderInput, Info, Mail, Printer, RefreshCw, Wand2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { ConfirmDialog } from "@casier/ui/custom/confirm-dialog";
import { CopyButton } from "@casier/ui/custom/copy-button";
import { SectionCard } from "@casier/ui/custom/section-card";
import { SwitchField } from "@casier/ui/custom/switch-field";
import { EditSheet, TextField } from "@casier/ui/custom/edit-sheet";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { COLLECT_DOMAIN, type Collect, printerUrl } from "../domain/company";
import { Note } from "./parts";

/**
 * Collecte et classement : adresse e-mail de collecte, imprimante virtuelle, puis automatisations
 * (renommage, classement). Les interrupteurs s'enregistrent tout de suite.
 */
export function CollectTab({
  collect,
  canEdit,
  onSave,
  newToken,
}: {
  collect: Collect;
  canEdit: boolean;
  onSave: (collect: Collect, message: string) => void;
  newToken: () => string;
}) {
  const { t } = useTranslation(["parametres-entreprise", "common"]);
  const [aliasOpen, setAliasOpen] = useState(false);
  const [alias, setAlias] = useState(collect.alias);
  const [aliasError, setAliasError] = useState<string>();
  const [confirmRegen, setConfirmRegen] = useState(false);
  const email = `${collect.alias}@${COLLECT_DOMAIN}`;
  const url = printerUrl(collect.printerToken);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <SectionCard
        icon={Mail}
        title={t("collect.email.title")}
        description={t("collect.email.description")}
        onEdit={
          canEdit
            ? () => {
                setAlias(collect.alias);
                setAliasError(undefined);
                setAliasOpen(true);
              }
            : undefined
        }
      >
        <div className="bg-muted/50 flex items-center gap-2 rounded-lg border px-3 py-2">
          <span className="min-w-0 flex-1 truncate font-mono text-sm">{email}</span>
          <CopyButton value={email} label={t("parts.copyLabel", { label: t("collect.email.copy") })} />
        </div>
      </SectionCard>

      <SectionCard icon={Printer} title={t("collect.printer.title")} description={t("collect.printer.description")}>
        <div className="bg-muted/50 flex items-center gap-2 rounded-lg border px-3 py-2">
          <span className="min-w-0 flex-1 truncate font-mono text-sm">{url}</span>
          <CopyButton value={url} label={t("parts.copyLabel", { label: t("collect.printer.copy") })} />
          {canEdit && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("collect.printer.regenerate")}
              title={t("collect.printer.regenerate")}
              onClick={() => setConfirmRegen(true)}
            >
              <RefreshCw />
            </Button>
          )}
        </div>
      </SectionCard>

      <SectionCard
        icon={Wand2}
        title={t("collect.automations.title")}
        description={t("collect.automations.description")}
        className="xl:col-span-2"
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div className="grid content-start gap-3 rounded-lg border p-4">
            <SwitchField
              label={t("collect.automations.rename")}
              description={t("collect.automations.renameHint")}
              checked={collect.autoRename}
              disabled={!canEdit}
              onCheckedChange={(autoRename) =>
                onSave(
                  { ...collect, autoRename },
                  t("collect.automations.rename", { context: autoRename ? "on" : "off" }),
                )
              }
            />
            <p className="text-muted-foreground flex items-center gap-2 pl-12 text-xs">
              <FileText className="size-3.5 shrink-0" />
              <span className="truncate">{t("collect.automations.example", { name: t("collect.renameExample") })}</span>
            </p>
          </div>
          <div className="grid content-start gap-3 rounded-lg border p-4">
            <SwitchField
              label={t("collect.automations.file")}
              description={t("collect.automations.fileHint")}
              checked={collect.autoFile}
              disabled={!canEdit}
              onCheckedChange={(autoFile) =>
                onSave({ ...collect, autoFile }, t("collect.automations.file", { context: autoFile ? "on" : "off" }))
              }
            />
            <p className="text-muted-foreground flex items-center gap-2 pl-12 text-xs">
              <FolderInput className="size-3.5 shrink-0" />
              {t("collect.automations.fileScope")}
            </p>
          </div>
        </div>
      </SectionCard>

      <EditSheet
        open={aliasOpen}
        onClose={() => setAliasOpen(false)}
        title={t("collect.email.title")}
        description={t("collect.alias.description")}
        onSubmit={() => {
          const v = alias.trim().toLowerCase();
          if (!/^[a-z0-9][a-z0-9._-]{2,40}$/.test(v)) {
            setAliasError(t("collect.alias.invalid"));
            return false;
          }
          onSave({ ...collect, alias: v }, t("collect.alias.saved"));
        }}
      >
        <TextField
          label={t("collect.alias.label")}
          value={alias}
          onChange={(e) => {
            setAlias(e.target.value);
            setAliasError(undefined);
          }}
          error={aliasError}
          suffix={`@${COLLECT_DOMAIN}`}
          className="[&_input]:pr-44"
        />
        <Note icon={Info}>{t("collect.alias.note")}</Note>
      </EditSheet>

      <ConfirmDialog
        open={confirmRegen}
        onOpenChange={setConfirmRegen}
        title={t("collect.regen.title")}
        description={t("collect.regen.description")}
        confirmLabel={t("collect.regen.confirm")}
        icon={RefreshCw}
        onConfirm={() => {
          onSave({ ...collect, printerToken: newToken() }, t("collect.regen.done"));
          toast.info(t("collect.regen.reminder"));
        }}
      />
    </div>
  );
}
