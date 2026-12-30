"use client";

import { Pencil, Plus, Repeat, Search, UserRound, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useTiers } from "@casier/tiers/application/use-tiers";
import type { Tier } from "@casier/tiers/domain/tier";
import { TierFormSheet } from "@casier/tiers/ui/tier-sheets";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@casier/ui/components/popover";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { Customer } from "../domain/sales-document";
import type {} from "../i18n/messages";
import { DocSection } from "./editor-parts";
import { foldText } from "@casier/core/text";

/**
 * Client du document : recherche dans la base clients qui s'ouvre sur place, « Nouveau client » (formulaire du module
 * clients), puis résumé avec « Modifier la fiche » (la fiche de la base et la copie du document changent ensemble).
 */
export function CustomerBlock({
  customer,
  onChange,
  showErrors,
  readOnly,
}: {
  customer: Customer | null;
  onChange: (customer: Customer | null) => void;
  showErrors: boolean;
  readOnly?: boolean;
}) {
  const { t } = useTranslation(["facturier", "common"]);
  const { tiers: clients, allTiers, add, update } = useTiers("client");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<{ client?: Tier; key: number } | null>(null);

  const q = foldText(query.trim());
  const found = clients
    .filter((c) => !q || foldText(`${c.name} ${c.contact} ${c.city} ${c.siret} ${c.customerNumber}`).includes(q))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  const pick = (client: Tier) => {
    onChange(client);
    setSearchOpen(false);
    setQuery("");
  };

  const trigger = customer ? (
    <Button variant="ghost" size="sm">
      <Repeat /> {t("customer.change")}
    </Button>
  ) : (
    <button
      type="button"
      className={cn(
        "text-muted-foreground hover:bg-muted/50 hover:text-foreground flex w-full items-center gap-3 rounded-lg border border-dashed px-4 py-5 text-left text-sm transition-colors",
        showErrors && "border-amber-500/60",
      )}
    >
      <span className="bg-muted grid size-9 place-items-center rounded-full">
        <Plus className="size-4" />
      </span>
      <span className="grid gap-0.5">
        <span className="text-foreground font-medium">{t("customer.add")}</span>
        <span>{t("customer.addHint")}</span>
      </span>
    </button>
  );

  const search = (
    <Popover
      open={searchOpen}
      onOpenChange={(o) => {
        setSearchOpen(o);
        if (!o) setQuery("");
      }}
    >
      <PopoverTrigger render={trigger} />
      <PopoverContent align="start" className="w-[min(26rem,calc(100vw-2rem))] gap-0 p-0">
        <div className="relative border-b">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && found[0]) {
                e.preventDefault();
                pick(found[0]);
              }
            }}
            placeholder={t("customer.search")}
            aria-label={t("customer.search")}
            className="h-11 rounded-none border-0 pl-9 shadow-none focus-visible:ring-0 dark:bg-transparent"
          />
        </div>
        <ul className="max-h-72 overflow-y-auto p-1">
          {found.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => pick(c)}
                className={cn(
                  "hover:bg-accent flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm",
                  c.id === customer?.id && "bg-accent/60",
                )}
              >
                <span className="bg-muted grid size-7 shrink-0 place-items-center rounded-full">
                  <UserRound className="size-3.5" />
                </span>
                <span className="grid min-w-0">
                  <span className="truncate font-medium">{c.name}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    {[c.city, c.siret && t("customer.siret", { siret: c.siret })].filter(Boolean).join(" · ") || "—"}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {found.length === 0 && (
            <li className="text-muted-foreground px-2 py-6 text-center text-sm">{t("customer.empty")}</li>
          )}
        </ul>
        <div className="border-t p-1">
          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              setForm({ key: Date.now() });
            }}
            className="hover:bg-accent flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm"
          >
            <Plus className="size-4" /> {t("customer.create")}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );

  return (
    <DocSection
      id="customer"
      title={t("sections.customer")}
      complete={customer !== null}
      showStatus={showErrors}
      action={
        customer &&
        !readOnly && (
          <div className="flex items-center gap-1">
            {search}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("customer.remove")}
              title={t("customer.remove")}
              onClick={() => onChange(null)}
            >
              <X />
            </Button>
          </div>
        )
      }
    >
      {customer ? (
        <div className="group/customer -mx-3 grid gap-0.5 rounded-lg px-3 py-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-medium">{customer.name}</span>
            {!readOnly && (
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={t("customer.edit")}
                title={t("customer.edit")}
                onClick={() =>
                  setForm({ client: clients.find((c) => c.id === customer.id) ?? customer, key: Date.now() })
                }
              >
                <Pencil />
              </Button>
            )}
          </div>
          {customer.contact && <span className="text-muted-foreground">{customer.contact}</span>}
          <span className="text-muted-foreground">
            {[customer.address, [customer.postalCode, customer.city].filter(Boolean).join(" ")]
              .filter(Boolean)
              .join(", ")}
          </span>
          <span className="text-muted-foreground flex flex-wrap gap-x-3">
            {customer.siret && <span>{t("customer.siret", { siret: customer.siret })}</span>}
            {customer.vatNumber && <span>{t("customer.vat", { vat: customer.vatNumber })}</span>}
            {customer.customerNumber && (
              <span>{t("customer.customerNumber", { number: customer.customerNumber })}</span>
            )}
            {customer.email && <span>{customer.email}</span>}
          </span>
        </div>
      ) : readOnly ? (
        <p className="text-muted-foreground text-sm">—</p>
      ) : (
        <>
          {search}
          {showErrors && <p className="text-sm text-amber-700 dark:text-amber-400">{t("customer.required")}</p>}
        </>
      )}

      {form && (
        <TierFormSheet
          key={form.key}
          open
          tier={form.client}
          defaultRole="client"
          existing={allTiers}
          onClose={() => setForm(null)}
          onSave={async (draft) => {
            try {
              if (form.client) {
                const updated = await update(form.client.id, draft);
                onChange(updated);
                toast.success(t("customer.updated"));
              } else {
                const created = await add(draft);
                onChange(created);
                toast.success(t("customer.created"));
              }
            } catch (err) {
              toast.error((err as Error).message);
              return false;
            }
          }}
        />
      )}
    </DocSection>
  );
}
