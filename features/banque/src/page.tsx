"use client";

import { ArrowDownLeft, ArrowUpRight, CircleAlert, Landmark, RefreshCw, Settings2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type * as React from "react";

import { useServices } from "@casier/account/lib/access-store";
import { useCurrentCompany } from "@casier/account/lib/current-company";
import { localDay } from "@casier/core/dates";
import { Button } from "@casier/ui/components/button";
import { PageStack } from "@casier/ui/components/page-stack";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useBanque } from "./application/use-banque";
import { filterTransactions, flows, NO_FILTERS, type TransactionFilters } from "./domain/transaction";
import { AccountCards } from "./ui/account-cards";
import { ConnectBankDialog } from "./ui/connect-bank";
import { TransactionFiltersBar, TransactionList } from "./ui/transaction-list";
import { TransactionSheet } from "./ui/transaction-sheet";
import { useMoney } from "./ui/use-money";

/**
 * Comptes bancaires de l'entreprise (espace entreprise) : comptes en cartes (solde, courbe sur 30 jours), chiffres du
 * mois, puis les transactions groupées par jour, filtrables, avec leur justificatif. Réglages : /banque/reglages.
 */
export default function BanquePage() {
  const { t } = useTranslation(["banque", "common"]);
  const { money, when } = useMoney();
  const company = useCurrentCompany();
  const { can } = useServices();
  const bank = useBanque();
  const [filters, setFilters] = useState<TransactionFilters>(NO_FILTERS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const today = localDay(new Date());
  const monthStart = `${today.slice(0, 8)}01`;
  const scoped = useMemo(
    () => (filters.accountId ? bank.transactions.filter((x) => x.accountId === filters.accountId) : bank.transactions),
    [bank.transactions, filters.accountId],
  );
  const visible = useMemo(() => filterTransactions(bank.transactions, filters), [bank.transactions, filters]);
  // Chiffres du mois, en euros seulement (les comptes en devise ne s'additionnent pas).
  const euro = scoped.filter((x) => bank.accounts.find((a) => a.id === x.accountId)?.currency === "EUR");
  const month = flows(euro, monthStart, today);
  const toJustify = scoped.filter((x) => !x.match).length;
  const lastSync = bank.connections
    .map((c) => c.lastSync)
    .sort()
    .at(-1);
  const syncing = bank.syncing.size > 0;
  const open = bank.transactions.find((x) => x.id === openId) ?? null;

  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold">{t("page.title")}</h1>
            <p className="text-muted-foreground text-sm">{t("page.description", { company: company.name })}</p>
          </div>
          <div className="flex items-center gap-2">
            {bank.connections.length > 0 && (
              <Button variant="outline" size="sm" disabled={syncing} onClick={() => void bank.syncAll()}>
                <RefreshCw className={cn(syncing && "animate-spin")} />
                {syncing
                  ? t("page.syncing")
                  : lastSync
                    ? t("page.syncedAt", { when: when(lastSync) })
                    : t("page.syncNow")}
              </Button>
            )}
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/banque/reglages" />}>
              <Settings2 /> {t("page.manage")}
            </Button>
          </div>
        </div>

        {bank.connections.length === 0 ? (
          <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
            <span className="bg-primary/10 text-primary grid size-12 place-items-center rounded-full">
              <Landmark className="size-6" />
            </span>
            <p className="text-lg font-semibold">{t("page.emptyTitle")}</p>
            <p className="text-muted-foreground max-w-md text-sm">{t("page.emptyText")}</p>
            {can("banque", "create") && <Button onClick={() => setConnecting(true)}>{t("page.connect")}</Button>}
          </div>
        ) : (
          <>
            <section aria-label={t("page.accounts")} className="grid gap-4">
              <AccountCards
                accounts={bank.accounts}
                connections={bank.connections}
                transactions={bank.transactions}
                today={today}
                selected={filters.accountId}
                onSelect={(accountId) => setFilters((f) => ({ ...f, accountId }))}
                onConnect={can("banque", "create") ? () => setConnecting(true) : undefined}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <Stat
                  icon={<ArrowDownLeft />}
                  tone="text-emerald-600 bg-emerald-500/10 dark:text-emerald-400"
                  label={`${t("page.income")} · ${t("page.thisMonth")}`}
                  value={money(month.income, "EUR", true)}
                />
                <Stat
                  icon={<ArrowUpRight />}
                  tone="text-rose-600 bg-rose-500/10 dark:text-rose-400"
                  label={`${t("page.spending")} · ${t("page.thisMonth")}`}
                  value={money(month.spending, "EUR", true)}
                />
                <Stat
                  icon={<CircleAlert />}
                  tone="text-amber-600 bg-amber-500/10 dark:text-amber-400"
                  label={t("page.toJustify")}
                  value={String(toJustify)}
                  onClick={toJustify ? () => setFilters((f) => ({ ...f, unmatched: true })) : undefined}
                />
              </div>
            </section>

            <section aria-label={t("page.transactions")} className="grid gap-4">
              <TransactionFiltersBar filters={filters} onChange={setFilters} count={visible.length} />
              <TransactionList
                transactions={visible}
                accounts={bank.accounts}
                resetKey={JSON.stringify(filters)}
                onOpen={(x) => setOpenId(x.id)}
              />
            </section>
          </>
        )}
      </div>

      <TransactionSheet
        tx={open}
        accounts={bank.accounts}
        editable={can("banque", "update")}
        onClose={() => setOpenId(null)}
        onUnmatch={(id) => bank.setMatch(id, null)}
        onNote={bank.setNote}
      />
      <ConnectBankDialog open={connecting} onOpenChange={setConnecting} />
    </PageStack>
  );
}

function Stat({
  icon,
  tone,
  label,
  value,
  onClick,
}: {
  icon: React.ReactNode;
  tone: string;
  label: string;
  value: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-full [&_svg]:size-4", tone)}>{icon}</span>
      <span className="grid text-left">
        <span className="text-muted-foreground text-xs first-letter:uppercase">{label}</span>
        <span className="text-lg font-semibold tabular-nums">{value}</span>
      </span>
    </>
  );
  const className = "bg-card flex items-center gap-3 rounded-xl border px-4 py-3";
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(className, "hover:border-foreground/20 transition")}>
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}
