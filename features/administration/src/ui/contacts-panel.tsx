"use client";

import { Lock, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Empty,
  EmptyState,
  FilterBar,
  SearchField,
  type Sort,
  SortableHead,
  sortRows,
  TablePagination,
  usePagination,
} from "@casier/ui/components/data-table";
import { formatPhone } from "@casier/core/format";
import { foldText } from "@casier/core/text";
import { ConfirmDialog } from "@casier/ui/custom/confirm-dialog";
import { Button } from "@casier/ui/components/button";
import { Label } from "@casier/ui/components/label";
import { Switch } from "@casier/ui/components/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@casier/ui/components/tooltip";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { type Contact, contactName } from "../domain/admin";

type Key = "name" | "email" | "phone";

export function ContactsPanel({ contacts, onChange }: { contacts: Contact[]; onChange: (list: Contact[]) => void }) {
  const { t } = useTranslation(["administration", "common"]);
  const [query, setQuery] = useState("");
  const [deletableOnly, setDeletableOnly] = useState(false);
  const [sort, setSort] = useState<Sort<Key>>({ key: "name", dir: "asc" });
  const [toDelete, setToDelete] = useState<Contact | null>(null);

  const q = foldText(query.trim());
  const qDigits = query.replace(/\D/g, "");
  const filtered = contacts.filter(
    (c) =>
      (!q ||
        foldText(`${c.firstName} ${c.lastName} ${c.email}`).includes(q) ||
        (qDigits.length >= 2 && c.phone.includes(qDigits))) &&
      (!deletableOnly || c.deletable),
  );
  const pagination = usePagination(
    sortRows(filtered, sort, (c, k) => (k === "name" ? `${c.lastName} ${c.firstName}` : c[k])),
  );
  const hasFilters = Boolean(q || deletableOnly);
  const resetFilters = () => {
    setQuery("");
    setDeletableOnly(false);
    pagination.resetPage();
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
      <FilterBar count={t("contacts.count", { count: filtered.length })}>
        <SearchField
          value={query}
          onChange={(v) => {
            setQuery(v);
            pagination.resetPage();
          }}
          placeholder={t("contacts.search")}
        />
        <div className="flex h-9 items-center gap-2 rounded-md border px-3">
          <Label htmlFor="deletable-only" className="text-sm font-normal">
            {t("contacts.deletableOnly")}
          </Label>
          <Switch
            id="deletable-only"
            checked={deletableOnly}
            onCheckedChange={(on) => {
              setDeletableOnly(on);
              pagination.resetPage();
            }}
          />
        </div>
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
                {head(t("columns.name"), "name", "pl-4")}
                {head(t("columns.email"), "email", "hidden md:table-cell")}
                {head(t("contacts.phone"), "phone", "w-44")}
                <TableHead className="w-16 pr-4">
                  <span className="sr-only">{t("columns.actions")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="pl-4 font-medium">{contactName(c)}</TableCell>
                  <TableCell className="text-muted-foreground hidden max-w-80 truncate md:table-cell" title={c.email}>
                    {c.email || <Empty />}
                  </TableCell>
                  <TableCell className="tabular-nums">{c.phone ? formatPhone(c.phone) : <Empty />}</TableCell>
                  <TableCell className="pr-4 text-right">
                    {c.deletable ? (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={t("contacts.deleteOf", { name: contactName(c) })}
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => setToDelete(c)}
                            />
                          }
                        >
                          <Trash2 />
                        </TooltipTrigger>
                        <TooltipContent>{t("common:actions.delete")}</TooltipContent>
                      </Tooltip>
                    ) : (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <span
                              tabIndex={0}
                              aria-label={t("contacts.lockedLabel")}
                              className="text-muted-foreground/50 inline-grid size-8 place-items-center rounded-md"
                            />
                          }
                        >
                          <Lock className="size-4" />
                        </TooltipTrigger>
                        <TooltipContent>{t("contacts.lockedHint")}</TooltipContent>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination pagination={pagination} itemLabel={t("tabs.contacts")} />
        </div>
      ) : (
        <EmptyState title={t("contacts.empty")} onReset={hasFilters ? resetFilters : undefined} />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={t("contacts.deleteTitle")}
        description={toDelete && t("contacts.deleteDescription", { name: contactName(toDelete) })}
        confirmLabel={t("common:actions.delete")}
        destructive
        onConfirm={() => {
          if (!toDelete) return;
          onChange(contacts.filter((x) => x.id !== toDelete.id));
          toast.success(t("contacts.deleted"), { description: contactName(toDelete) });
        }}
      />
    </div>
  );
}
