"use client";

import { FileText, Unlink } from "lucide-react";
import type * as React from "react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@casier/ui/components/sheet";
import { Textarea } from "@casier/ui/components/textarea";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { BankAccount } from "../domain/bank";
import { merchantOf, type Transaction } from "../domain/transaction";
import { CategoryIcon } from "./category-icon";
import { MatchBadge } from "./transaction-list";
import { useMoney } from "./use-money";

/** Détail d'une transaction dans un panneau latéral : libellé brut, compte, devise, justificatif et note. */
export function TransactionSheet({
  tx,
  accounts,
  editable,
  onClose,
  onUnmatch,
  onNote,
}: {
  tx: Transaction | null;
  accounts: BankAccount[];
  editable: boolean;
  onClose: () => void;
  onUnmatch: (id: string) => void;
  onNote: (id: string, note: string) => void;
}) {
  return (
    <Sheet open={tx !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        {tx && (
          <Detail key={tx.id} tx={tx} accounts={accounts} editable={editable} onUnmatch={onUnmatch} onNote={onNote} />
        )}
      </SheetContent>
    </Sheet>
  );
}

function Detail({
  tx,
  accounts,
  editable,
  onUnmatch,
  onNote,
}: {
  tx: Transaction;
  accounts: BankAccount[];
  editable: boolean;
  onUnmatch: (id: string) => void;
  onNote: (id: string, note: string) => void;
}) {
  const { t } = useTranslation("banque");
  const { money, day, number } = useMoney();
  const [note, setNote] = useState(tx.note ?? "");
  const account = accounts.find((a) => a.id === tx.accountId);
  const rate = tx.original && Math.abs(tx.amount) / tx.original.amount;

  const rows: [string, React.ReactNode][] = [
    [t("detail.date"), day(tx.date)],
    [t("detail.account"), account ? `${account.name} · •• ${account.last4}` : "—"],
    [t("detail.means"), t(`means.${tx.means}`)],
    [t("detail.category"), t(`categories.${tx.category}`)],
    ...(tx.original && rate
      ? ([
          [
            t("detail.original"),
            <>
              {number(tx.original.amount)} {tx.original.currency}
              <span className="text-muted-foreground block text-xs">
                {t("detail.rate", { currency: tx.original.currency, rate: rate.toFixed(5) })}
              </span>
            </>,
          ],
        ] as [string, React.ReactNode][])
      : []),
  ];

  return (
    <>
      <SheetHeader className="gap-4 border-b px-6 py-5 pr-12">
        <div className="flex items-center gap-3">
          <CategoryIcon category={tx.category} className="size-11" />
          <div className="min-w-0">
            <SheetTitle className="truncate text-lg font-semibold">{merchantOf(tx.label)}</SheetTitle>
            <SheetDescription>{t("detail.title")}</SheetDescription>
          </div>
        </div>
        <p
          className={cn(
            "text-3xl font-semibold tracking-tight tabular-nums",
            tx.amount > 0 && "text-emerald-600 dark:text-emerald-400",
          )}
        >
          {money(tx.amount, account?.currency, true)}
        </p>
      </SheetHeader>

      <div className="grid gap-6 overflow-y-auto px-6 py-5">
        <section className="grid gap-1">
          <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{t("detail.rawLabel")}</h3>
          <p className="bg-muted/60 rounded-md px-3 py-2 font-mono text-xs break-words">{tx.label}</p>
        </section>

        <dl className="grid grid-cols-[minmax(0,10rem)_1fr] gap-x-4 gap-y-3 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">{t("detail.receipt")}</h3>
          {tx.match ? (
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <FileText className="text-muted-foreground size-5 shrink-0" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{tx.match.name}</span>
              {editable && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("detail.unmatch")}
                  title={t("detail.unmatch")}
                  onClick={() => {
                    onUnmatch(tx.id);
                    toast.success(t("detail.unmatched"));
                  }}
                >
                  <Unlink />
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-1 rounded-lg border border-dashed p-3 text-sm">
              <MatchBadge tx={tx} />
              <p className="text-muted-foreground">{t("detail.noReceipt")}</p>
              <p className="text-muted-foreground text-xs">{t("detail.receiptHint")}</p>
            </div>
          )}
        </section>

        <section className="grid gap-2">
          <label htmlFor="tx-note" className="text-sm font-semibold">
            {t("detail.note")}
          </label>
          <Textarea
            id="tx-note"
            value={note}
            disabled={!editable}
            maxLength={255}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("detail.notePlaceholder")}
          />
          {editable && note !== (tx.note ?? "") && (
            <Button
              size="sm"
              className="justify-self-end"
              onClick={() => {
                onNote(tx.id, note);
                toast.success(t("detail.noteSaved"));
              }}
            >
              {t("detail.saveNote")}
            </Button>
          )}
        </section>
      </div>
    </>
  );
}
