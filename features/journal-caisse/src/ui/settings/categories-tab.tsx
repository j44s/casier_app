"use client";

import { LayoutGrid, Plus } from "lucide-react";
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
  GOODS_TYPES,
  type GoodsType,
  isCategoryValid,
  type ProductCategory,
  VAT_RATES,
  vatLabel,
  type VatRateId,
} from "../../domain/cash-journal";
import { EditRowActions, RowActions, SettingsEmptyBox } from "./shared";

const EMPTY_CATEGORY: Omit<ProductCategory, "id"> = {
  name: "",
  vatRate: "v20",
  goodsType: "biens",
  accountingCode: "",
  analyticCode: "",
};

/** Onglet « Catégories » des paramètres du journal de caisse. */
export function CategoriesTab() {
  const { t } = useTranslation(["journal-caisse", "common"]);
  const { can } = useServices();
  const canEdit = can("journal-caisse-parametres", "update");
  const canCreate = can("journal-caisse-parametres", "create");
  const canDelete = can("journal-caisse-parametres", "delete");
  const { state, addCategory, updateCategory, removeCategory, restoreCategory } = useCashJournal();

  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<ProductCategory, "id">>(EMPTY_CATEGORY);

  const startAdd = () => {
    setEditingId(null);
    setDraft(EMPTY_CATEGORY);
    setAdding(true);
  };
  const startEdit = (c: ProductCategory) => {
    setAdding(false);
    setDraft({
      name: c.name,
      vatRate: c.vatRate,
      goodsType: c.goodsType,
      accountingCode: c.accountingCode,
      analyticCode: c.analyticCode,
    });
    setEditingId(c.id);
  };
  const save = () => {
    if (!isCategoryValid(draft)) {
      toast.error(t("settings.validation"));
      return;
    }
    const clean = {
      ...draft,
      name: draft.name.trim(),
      accountingCode: draft.accountingCode.trim(),
      analyticCode: draft.analyticCode.trim(),
    };
    if (adding) {
      addCategory(clean);
      setAdding(false);
      toast.success(t("settings.categories.added"));
    } else if (editingId) {
      updateCategory(editingId, clean);
      setEditingId(null);
      toast.success(t("settings.categories.updated"));
    }
  };
  const cancel = () => {
    setAdding(false);
    setEditingId(null);
  };
  const remove = (c: ProductCategory) => {
    removeCategory(c.id);
    toast.success(t("settings.categories.deleted"), {
      description: c.name,
      action: { label: t("common:actions.cancel"), onClick: () => restoreCategory(c) },
    });
  };

  const renderEditRow = (key: string) => (
    <TableRow key={key}>
      <TableCell className="pl-4">
        <Input
          autoFocus
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          placeholder={t("settings.categories.namePlaceholder")}
          aria-label={t("settings.categories.name")}
        />
      </TableCell>
      <TableCell>
        <Select
          items={VAT_RATES.map((v) => ({ value: v.id, label: v.label }))}
          value={draft.vatRate}
          onValueChange={(v) => v && setDraft((d) => ({ ...d, vatRate: v as VatRateId }))}
        >
          <SelectTrigger className="w-28" aria-label={t("settings.categories.vat")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {VAT_RATES.map((v) => (
              <SelectItem key={v.id} value={v.id}>
                {v.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        <Select
          items={GOODS_TYPES.map((g) => ({ value: g, label: t(`settings.goodsTypes.${g}`) }))}
          value={draft.goodsType}
          onValueChange={(v) => v && setDraft((d) => ({ ...d, goodsType: v as GoodsType }))}
        >
          <SelectTrigger className="w-32" aria-label={t("settings.categories.goodsType")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {GOODS_TYPES.map((g) => (
              <SelectItem key={g} value={g}>
                {t(`settings.goodsTypes.${g}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        <Input
          value={draft.accountingCode}
          onChange={(e) => setDraft((d) => ({ ...d, accountingCode: e.target.value }))}
          placeholder={t("settings.categories.accountingPlaceholder")}
          aria-label={t("settings.categories.accountingCode")}
        />
      </TableCell>
      <TableCell>
        <Input
          value={draft.analyticCode}
          onChange={(e) => setDraft((d) => ({ ...d, analyticCode: e.target.value }))}
          placeholder={t("settings.categories.analyticPlaceholder")}
          aria-label={t("settings.categories.analyticCode")}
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
            <Plus /> {t("settings.categories.add")}
          </Button>
        )}
      </div>

      {state.categories.length > 0 || adding ? (
        <div className="bg-card overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-4">
                  {t("settings.categories.name")} <span className="text-destructive">*</span>
                </TableHead>
                <TableHead className="w-32">
                  {t("settings.categories.vat")} <span className="text-destructive">*</span>
                </TableHead>
                <TableHead className="w-36">
                  {t("settings.categories.goodsType")} <span className="text-destructive">*</span>
                </TableHead>
                <TableHead className="w-40">
                  {t("settings.categories.accountingCode")} <span className="text-destructive">*</span>
                </TableHead>
                <TableHead className="w-40">{t("settings.categories.analyticCode")}</TableHead>
                <TableHead className="w-24 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.categories.map((c) =>
                editingId === c.id ? (
                  renderEditRow(c.id)
                ) : (
                  <TableRow key={c.id}>
                    <TableCell className="pl-4 font-medium">{c.name}</TableCell>
                    <TableCell className="tabular-nums">{vatLabel(c.vatRate)}</TableCell>
                    <TableCell>{t(`settings.goodsTypes.${c.goodsType}`)}</TableCell>
                    <TableCell className="font-mono text-xs">{c.accountingCode}</TableCell>
                    <TableCell className="font-mono text-xs">{c.analyticCode || "—"}</TableCell>
                    <RowActions
                      canEdit={canEdit}
                      canDelete={canDelete}
                      onEdit={() => startEdit(c)}
                      onDelete={() => remove(c)}
                    />
                  </TableRow>
                ),
              )}
              {adding && renderEditRow("new")}
            </TableBody>
          </Table>
        </div>
      ) : (
        <SettingsEmptyBox icon={LayoutGrid} text={t("settings.categories.empty")} />
      )}
    </div>
  );
}
