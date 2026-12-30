"use client";

import { Search } from "lucide-react";
import { useState } from "react";

import { useTiers } from "@casier/tiers/application/use-tiers";
import { formatCents } from "@casier/core/amount";
import { formatDay } from "@casier/core/dates";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@casier/ui/components/dialog";
import { Input } from "@casier/ui/components/input";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useInvoices } from "../application/use-invoices";
import type { Invoice } from "../domain/invoice";
import type {} from "../i18n/messages";
import { foldText } from "@casier/core/text";

/** Factures qu'un avoir peut rectifier : émises (pas les brouillons), pas les avoirs ; les plus récentes d'abord. */
function useCreditableInvoices() {
  const { invoices } = useInvoices();
  return invoices
    .filter((i) => i.kind === "invoice" && i.status !== "draft")
    .sort((a, b) => b.issuedOn.localeCompare(a.issuedOn) || b.number.localeCompare(a.number));
}

/** Liste de factures avec recherche (client ou numéro) : la fenêtre « Créer un avoir » et la propriété de l'avoir. */
export function InvoicePickerList({
  selectedId,
  onPick,
  autoFocus,
}: {
  selectedId?: string;
  onPick: (invoice: Invoice) => void;
  autoFocus?: boolean;
}) {
  const { t } = useTranslation(["factures", "common"]);
  const locale = useLocale();
  const { byId } = useTiers("client");
  const invoices = useCreditableInvoices();
  const [query, setQuery] = useState("");
  const name = (i: Invoice) => i.content?.customer?.name ?? byId.get(i.clientId)?.name ?? t("tab.unknownClient");
  const q = foldText(query.trim());
  const found = invoices.filter((i) => !q || foldText(`${i.number} ${name(i)}`).includes(q));

  return (
    <div className="grid">
      <div className="relative border-b">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && found[0]) {
              e.preventDefault();
              onPick(found[0]);
            }
          }}
          placeholder={t("picker.search")}
          aria-label={t("picker.search")}
          className="h-11 rounded-none border-0 pl-9 shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
      </div>
      <ul className="max-h-80 overflow-y-auto p-1">
        {found.map((i) => (
          <li key={i.id}>
            <button
              type="button"
              onClick={() => onPick(i)}
              className={cn(
                "hover:bg-accent flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm",
                i.id === selectedId && "bg-accent/60",
              )}
            >
              <span className="grid min-w-0 flex-1">
                <span className="truncate font-medium">{name(i)}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {i.number} · {formatDay(i.issuedOn, locale)}
                </span>
              </span>
              <span className="text-sm tabular-nums">{formatCents(i.grossCents, locale)}</span>
            </button>
          </li>
        ))}
        {found.length === 0 && (
          <li className="text-muted-foreground px-2 py-6 text-center text-sm">{t("picker.empty")}</li>
        )}
      </ul>
    </div>
  );
}

/** « Créer un avoir » depuis la liste : choisir d'abord la facture à rectifier. */
export function OriginInvoiceDialog({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (invoice: Invoice) => void;
}) {
  const { t } = useTranslation(["factures"]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle>{t("picker.title")}</DialogTitle>
          <DialogDescription>{t("picker.description")}</DialogDescription>
        </DialogHeader>
        <InvoicePickerList onPick={onPick} autoFocus />
      </DialogContent>
    </Dialog>
  );
}
