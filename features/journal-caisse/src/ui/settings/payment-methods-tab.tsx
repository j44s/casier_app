"use client";

import { Plus, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useServices } from "@casier/account/lib/access-store";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useCashJournal } from "../../application/use-cash-journal";
import {
  isPaymentMethodValid,
  PAYMENT_METHOD_KINDS,
  type PaymentMethodConfig,
  type PaymentMethodKind,
} from "../../domain/cash-journal";
import { EditRowActions, RowActions, SettingsEmptyBox } from "./shared";

const EMPTY_PAYMENT_METHOD: Omit<PaymentMethodConfig, "id"> = {
  name: "",
  kind: "carte",
  accountingCode: "",
  journalCode: "",
};

/** Onglet « Moyens de paiement » des paramètres du journal de caisse. */
export function PaymentMethodsTab() {
  const { t } = useTranslation(["journal-caisse", "common"]);
  const { can } = useServices();
  const canEdit = can("journal-caisse-parametres", "update");
  const canCreate = can("journal-caisse-parametres", "create");
  const canDelete = can("journal-caisse-parametres", "delete");
  const { state, addPaymentMethod, updatePaymentMethod, removePaymentMethod, restorePaymentMethod } = useCashJournal();

  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<PaymentMethodConfig, "id">>(EMPTY_PAYMENT_METHOD);

  const startAdd = () => {
    setEditingId(null);
    setDraft(EMPTY_PAYMENT_METHOD);
    setAdding(true);
  };
  const startEdit = (m: PaymentMethodConfig) => {
    setAdding(false);
    setDraft({ name: m.name, kind: m.kind, accountingCode: m.accountingCode, journalCode: m.journalCode });
    setEditingId(m.id);
  };
  const save = () => {
    if (!isPaymentMethodValid(draft)) {
      toast.error(t("settings.validation"));
      return;
    }
    const clean = {
      ...draft,
      name: draft.name.trim(),
      accountingCode: draft.accountingCode.trim(),
      journalCode: draft.journalCode.trim(),
    };
    if (adding) {
      addPaymentMethod(clean);
      setAdding(false);
      toast.success(t("settings.paymentMethods.added"));
    } else if (editingId) {
      updatePaymentMethod(editingId, clean);
      setEditingId(null);
      toast.success(t("settings.paymentMethods.updated"));
    }
  };
  const cancel = () => {
    setAdding(false);
    setEditingId(null);
  };
  const remove = (m: PaymentMethodConfig) => {
    removePaymentMethod(m.id);
    toast.success(t("settings.paymentMethods.deleted"), {
      description: m.name,
      action: { label: t("common:actions.cancel"), onClick: () => restorePaymentMethod(m) },
    });
  };

  const renderEditRow = (key: string) => (
    <TableRow key={key}>
      <TableCell className="pl-4">
        <Input
          autoFocus
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          placeholder={t("settings.paymentMethods.namePlaceholder")}
          aria-label={t("settings.paymentMethods.name")}
        />
      </TableCell>
      <TableCell>
        <Select
          items={PAYMENT_METHOD_KINDS.map((k) => ({ value: k, label: t(`settings.paymentKinds.${k}`) }))}
          value={draft.kind}
          onValueChange={(v) => v && setDraft((d) => ({ ...d, kind: v as PaymentMethodKind }))}
        >
          <SelectTrigger className="w-40" aria-label={t("settings.paymentMethods.kind")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAYMENT_METHOD_KINDS.map((k) => (
              <SelectItem key={k} value={k}>
                {t(`settings.paymentKinds.${k}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        <Input
          value={draft.accountingCode}
          onChange={(e) => setDraft((d) => ({ ...d, accountingCode: e.target.value }))}
          placeholder={t("settings.paymentMethods.accountingPlaceholder")}
          aria-label={t("settings.paymentMethods.accountingCode")}
        />
      </TableCell>
      <TableCell>
        <Input
          value={draft.journalCode}
          onChange={(e) => setDraft((d) => ({ ...d, journalCode: e.target.value }))}
          placeholder={t("settings.paymentMethods.journalPlaceholder")}
          aria-label={t("settings.paymentMethods.journalCode")}
        />
      </TableCell>
      <EditRowActions onSave={save} onCancel={cancel} />
    </TableRow>
  );

  return (
    <div className="grid content-start gap-4">
      <div className="flex justify-end">
        {canCreate && (
          <Button onClick={startAdd} disabled={adding}>
            <Plus /> {t("settings.paymentMethods.add")}
          </Button>
        )}
      </div>

      {state.paymentMethods.length > 0 || adding ? (
        <div className="bg-card overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-4">
                  {t("settings.paymentMethods.name")} <span className="text-destructive">*</span>
                </TableHead>
                <TableHead className="w-44">
                  {t("settings.paymentMethods.kind")} <span className="text-destructive">*</span>
                </TableHead>
                <TableHead className="w-44">
                  {t("settings.paymentMethods.accountingCode")} <span className="text-destructive">*</span>
                </TableHead>
                <TableHead className="w-40">{t("settings.paymentMethods.journalCode")}</TableHead>
                <TableHead className="w-24 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.paymentMethods.map((m) =>
                editingId === m.id ? (
                  renderEditRow(m.id)
                ) : (
                  <TableRow key={m.id}>
                    <TableCell className="pl-4 font-medium">{m.name}</TableCell>
                    <TableCell>{t(`settings.paymentKinds.${m.kind}`)}</TableCell>
                    <TableCell className="font-mono text-xs">{m.accountingCode}</TableCell>
                    <TableCell className="font-mono text-xs">{m.journalCode || "—"}</TableCell>
                    <RowActions
                      canEdit={canEdit}
                      canDelete={canDelete}
                      onEdit={() => startEdit(m)}
                      onDelete={() => remove(m)}
                    />
                  </TableRow>
                ),
              )}
              {adding && renderEditRow("new")}
            </TableBody>
          </Table>
        </div>
      ) : (
        <SettingsEmptyBox icon={Wallet} text={t("settings.paymentMethods.empty")} />
      )}
    </div>
  );
}
