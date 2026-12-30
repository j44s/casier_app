"use client";

import { Scale } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  FilterBar,
  SearchField,
  type Sort,
  SortableHead,
  sortRows,
  TablePagination,
  usePagination,
} from "@casier/ui/components/data-table";
import { formatSiret } from "@casier/core/format";
import { foldText } from "@casier/core/text";
import { FacetFilter } from "@casier/ui/components/filters";
import { Badge } from "@casier/ui/components/badge";
import { Button } from "@casier/ui/components/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Switch } from "@casier/ui/components/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { LEGAL_FORMS } from "@casier/core/mock";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import type { AdminCompany } from "../domain/admin";

type Key = "fileNumber" | "name" | "email" | "siret" | "legalForm";

const MANAGEMENT = ["all", "on", "off"] as const;

export function CompaniesPanel({
  companies,
  onChange,
}: {
  companies: AdminCompany[];
  onChange: (companies: AdminCompany[]) => void;
}) {
  const { t } = useTranslation(["administration", "common"]);
  const managementItems = MANAGEMENT.map((value) => ({ value, label: t(`companies.managementFilter.${value}`) }));
  const [query, setQuery] = useState("");
  const [forms, setForms] = useState<string[]>([]);
  const [management, setManagement] = useState("all");
  const [sort, setSort] = useState<Sort<Key>>({ key: "name", dir: "asc" });

  const q = foldText(query.trim());
  const filtered = companies.filter(
    (c) =>
      (!q || foldText(`${c.fileNumber} ${c.name} ${c.email} ${c.siret}`).includes(q)) &&
      (!forms.length || forms.includes(c.legalForm)) &&
      (management === "all" || c.adminManagement === (management === "on")),
  );
  const pagination = usePagination(sortRows(filtered, sort, (c, k) => c[k]));
  const hasFilters = Boolean(q || forms.length || management !== "all");
  const resetFilters = () => {
    setQuery("");
    setForms([]);
    setManagement("all");
    pagination.resetPage();
  };

  const toggle = (c: AdminCompany, on: boolean) => {
    onChange(companies.map((x) => (x.id === c.id ? { ...x, adminManagement: on } : x)));
    toast.success(t(on ? "companies.managementEnabled" : "companies.managementDisabled"), {
      description: c.name,
    });
  };

  const head = (label: string, column: Key, className?: string) => (
    <SortableHead
      label={label}
      column={column}
      sort={sort}
      onSort={(s) => {
        setSort(s);
        pagination.resetPage();
      }}
      className={className}
    />
  );

  return (
    <div className="grid content-start gap-4">
      <FilterBar count={t("companies.count", { count: filtered.length })}>
        <SearchField
          value={query}
          onChange={(v) => {
            setQuery(v);
            pagination.resetPage();
          }}
          placeholder={t("companies.search")}
        />
        <FacetFilter
          icon={Scale}
          label={t("companies.legalForm")}
          options={LEGAL_FORMS.map((f) => ({
            value: f,
            label: f,
            count: companies.filter((c) => c.legalForm === f).length,
          }))}
          selected={forms}
          onChange={(v) => {
            setForms(v);
            pagination.resetPage();
          }}
        />
        <Select
          items={managementItems}
          value={management}
          onValueChange={(v) => {
            if (!v) return;
            setManagement(v);
            pagination.resetPage();
          }}
        >
          <SelectTrigger className="w-48" aria-label={t("companies.management")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {managementItems.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            {t("common:actions.reset")}
          </Button>
        )}
      </FilterBar>

      {filtered.length ? (
        <div className="bg-card overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                {head(t("companies.fileNumber"), "fileNumber", "w-36 pl-4")}
                {head(t("columns.name"), "name")}
                {head(t("columns.email"), "email", "hidden lg:table-cell")}
                {head(t("companies.siret"), "siret", "hidden w-48 md:table-cell")}
                {head(t("companies.legalForm"), "legalForm", "w-40")}
                <TableHead className="w-44 pr-4">{t("companies.management")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="pl-4 font-mono text-xs tabular-nums">{c.fileNumber}</TableCell>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-muted-foreground hidden max-w-64 truncate lg:table-cell" title={c.email}>
                    {c.email}
                  </TableCell>
                  <TableCell className="hidden tabular-nums md:table-cell">{formatSiret(c.siret)}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{c.legalForm}</Badge>
                  </TableCell>
                  <TableCell className="pr-4">
                    <Switch
                      checked={c.adminManagement}
                      onCheckedChange={(on) => toggle(c, on)}
                      aria-label={t("companies.managementOf", { name: c.name })}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination pagination={pagination} itemLabel={t("tabs.entreprises")} />
        </div>
      ) : (
        <EmptyState title={t("companies.empty")} onReset={hasFilters ? resetFilters : undefined} />
      )}
    </div>
  );
}
