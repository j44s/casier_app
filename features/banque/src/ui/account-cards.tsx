"use client";

import { CreditCard, Plus } from "lucide-react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { BankAccount, BankConnection } from "../domain/bank";
import { balanceHistory, type Transaction } from "../domain/transaction";
import { BankLogo } from "./bank-logo";
import { Sparkline } from "./sparkline";
import { useMoney } from "./use-money";

/**
 * Comptes en cartes cliquables : banque, nom, solde et courbe sur 30 jours. Cliquer sur une carte filtre la liste
 * des transactions sur ce compte ; cliquer à nouveau retire le filtre.
 */
export function AccountCards({
  accounts,
  connections,
  transactions,
  today,
  selected,
  onSelect,
  onConnect,
}: {
  accounts: BankAccount[];
  connections: BankConnection[];
  transactions: Transaction[];
  today: string;
  selected?: string;
  onSelect: (id: string | undefined) => void;
  onConnect?: () => void;
}) {
  const { t } = useTranslation("banque");
  const { money } = useMoney();
  const bankOf = (a: BankAccount) => connections.find((c) => c.id === a.connectionId)?.bankId ?? "";

  return (
    <ul className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pt-1 pb-2 [scrollbar-width:thin]">
      {accounts.map((a) => {
        const active = selected === a.id;
        const debit = a.debitAccountId && accounts.find((x) => x.id === a.debitAccountId);
        return (
          <li key={a.id} className="w-64 shrink-0 snap-start">
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? undefined : a.id)}
              className={cn(
                "bg-card hover:border-foreground/20 focus-visible:ring-ring/50 grid h-full w-full gap-3 rounded-xl border p-4 text-left shadow-xs transition outline-none focus-visible:ring-3",
                active && "border-primary ring-primary/20 ring-3",
                selected && !active && "opacity-60",
              )}
            >
              <span className="flex items-center gap-3">
                <BankLogo bankId={bankOf(a)} className="size-8" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{a.name}</span>
                  <span className="text-muted-foreground flex items-center gap-1 truncate text-xs">
                    {a.kind === "carte" && <CreditCard className="size-3" />}
                    {t(`kinds.${a.kind}`)} · •• {a.last4}
                  </span>
                </span>
              </span>
              <span
                className={cn("text-2xl font-semibold tracking-tight tabular-nums", a.balance < 0 && "text-rose-600")}
              >
                {money(a.balance, a.currency)}
              </span>
              <Sparkline
                values={balanceHistory(
                  a.balance,
                  transactions.filter((x) => x.accountId === a.id),
                  today,
                )}
                label={t("page.history")}
              />
              {debit && (
                <span className="text-muted-foreground -mt-1 truncate text-xs">
                  {t("page.debitedFrom", { account: debit.name })}
                </span>
              )}
            </button>
          </li>
        );
      })}
      {onConnect && (
        <li className="w-48 shrink-0 snap-start">
          <button
            type="button"
            onClick={onConnect}
            className="text-muted-foreground hover:text-foreground hover:border-foreground/30 grid h-full min-h-40 w-full place-content-center justify-items-center gap-2 rounded-xl border-2 border-dashed p-4 text-sm font-medium transition"
          >
            <Plus className="size-5" />
            {t("page.connect")}
          </button>
        </li>
      )}
    </ul>
  );
}
