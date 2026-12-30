"use client";

import { Info, Plus, Store } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useServices } from "@casier/account/lib/access-store";
import { Alert, AlertDescription } from "@casier/ui/components/alert";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useCashJournal } from "../../application/use-cash-journal";
import { type CashRegister, isRegisterValid } from "../../domain/cash-journal";
import { RegistersReadOnlyGrid } from "./registers-read-only-grid";
import { EditRowActions, RowActions, SettingsEmptyBox } from "./shared";

/** Onglet « Caisses » des paramètres du journal de caisse. */
export function RegistersTab() {
  const { t } = useTranslation(["journal-caisse", "common"]);
  const { can } = useServices();
  const canEdit = can("journal-caisse-parametres", "update");
  const canCreate = can("journal-caisse-parametres", "create");
  const canDelete = can("journal-caisse-parametres", "delete");
  const isReadOnly = !canCreate && !canEdit && !canDelete;
  const { state, addRegister, updateRegister, removeRegister, restoreRegister } = useCashJournal();

  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<CashRegister, "id">>({ name: "", accountingCode: "", journalCode: "" });

  const startAdd = () => {
    setEditingId(null);
    setDraft({ name: "", accountingCode: "", journalCode: "" });
    setAdding(true);
  };
  const startEdit = (r: CashRegister) => {
    setAdding(false);
    setDraft({ name: r.name, accountingCode: r.accountingCode, journalCode: r.journalCode });
    setEditingId(r.id);
  };
  const save = () => {
    if (!isRegisterValid(draft)) {
      toast.error(t("settings.validation"));
      return;
    }
    const clean = {
      name: draft.name.trim(),
      accountingCode: draft.accountingCode.trim(),
      journalCode: draft.journalCode.trim(),
    };
    if (adding) {
      addRegister(clean);
      setAdding(false);
      toast.success(t("settings.registers.added"));
    } else if (editingId) {
      updateRegister(editingId, clean);
      setEditingId(null);
      toast.success(t("settings.registers.updated"));
    }
  };
  const cancel = () => {
    setAdding(false);
    setEditingId(null);
  };
  const remove = (r: CashRegister) => {
    removeRegister(r.id);
    toast.success(t("settings.registers.deleted"), {
      description: r.name,
      action: { label: t("common:actions.cancel"), onClick: () => restoreRegister(r) },
    });
  };

  const renderEditRow = (key: string) => (
    <TableRow key={key}>
      <TableCell className="pl-4">
        <Input
          autoFocus
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          placeholder={t("settings.registers.namePlaceholder")}
          aria-label={t("settings.registers.name")}
        />
      </TableCell>
      <TableCell>
        <Input
          value={draft.accountingCode}
          onChange={(e) => setDraft((d) => ({ ...d, accountingCode: e.target.value }))}
          placeholder={t("settings.registers.accountingPlaceholder")}
          aria-label={t("settings.registers.accountingCode")}
        />
      </TableCell>
      <TableCell>
        <Input
          value={draft.journalCode}
          onChange={(e) => setDraft((d) => ({ ...d, journalCode: e.target.value }))}
          placeholder={t("settings.registers.journalPlaceholder")}
          aria-label={t("settings.registers.journalCode")}
        />
      </TableCell>
      <EditRowActions onSave={save} onCancel={cancel} />
    </TableRow>
  );

  if (isReadOnly) return <RegistersReadOnlyGrid />;

  return (
    <div className="grid content-start gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Alert className="bg-muted/50 flex-1 border-transparent py-2.5">
          <Info className="text-muted-foreground" />
          <AlertDescription>{t("settings.sharedNotice")}</AlertDescription>
        </Alert>
        {canCreate && (
          <Button onClick={startAdd} disabled={adding}>
            <Plus /> {t("settings.registers.add")}
          </Button>
        )}
      </div>

      {state.registers.length > 0 || adding ? (
        <div className="bg-card overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-4">
                  {t("settings.registers.name")} <span className="text-destructive">*</span>
                </TableHead>
                <TableHead className="w-48">
                  {t("settings.registers.accountingCode")} <span className="text-destructive">*</span>
                </TableHead>
                <TableHead className="w-48">{t("settings.registers.journalCode")}</TableHead>
                <TableHead className="w-24 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.registers.map((r) =>
                editingId === r.id ? (
                  renderEditRow(r.id)
                ) : (
                  <TableRow key={r.id}>
                    <TableCell className="pl-4 font-medium">{r.name}</TableCell>
                    <TableCell className="font-mono text-xs">{r.accountingCode}</TableCell>
                    <TableCell className="font-mono text-xs">{r.journalCode || "—"}</TableCell>
                    <RowActions
                      canEdit={canEdit}
                      canDelete={canDelete}
                      onEdit={() => startEdit(r)}
                      onDelete={() => remove(r)}
                    />
                  </TableRow>
                ),
              )}
              {adding && renderEditRow("new")}
            </TableBody>
          </Table>
        </div>
      ) : (
        <SettingsEmptyBox icon={Store} text={t("settings.registers.empty")} />
      )}
    </div>
  );
}
