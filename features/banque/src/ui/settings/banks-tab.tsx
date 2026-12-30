"use client";

import { CheckCircle2, CircleAlert, type LucideIcon, Plus, RefreshCw, Trash2, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@casier/ui/components/alert";
import { Button } from "@casier/ui/components/button";
import { ConfirmDialog } from "@casier/ui/custom/confirm-dialog";
import { StatusBadge, type StatusTone } from "@casier/ui/custom/status-badge";
import { SwitchField } from "@casier/ui/custom/switch-field";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useBanque } from "../../application/use-banque";
import { bankById, type ConnectionStatus } from "../../domain/bank";
import { accountsOf } from "../../domain/state";
import { BankLogo } from "../bank-logo";
import { ConnectBankDialog } from "../connect-bank";
import { useMoney } from "../use-money";

const STATUS: Record<ConnectionStatus, { icon: LucideIcon; tone: StatusTone }> = {
  synced: { icon: CheckCircle2, tone: "success" },
  reconnect: { icon: TriangleAlert, tone: "warning" },
  error: { icon: CircleAlert, tone: "danger" },
};

/** Banques connectées : liste à gauche, détail de la banque choisie à droite (synchronisation, comptes, retrait). */
export function BanksTab({
  canCreate,
  canUpdate,
  canDelete,
}: {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}) {
  const { t } = useTranslation("banque");
  const { money, when } = useMoney();
  const bank = useBanque();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const current = bank.connections.find((c) => c.id === selectedId) ?? bank.connections[0];
  const name = (bankId: string) => bankById(bankId)?.name ?? bankId;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <section className="bg-card grid gap-2 rounded-xl border p-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-semibold">{t("settings.tabs.banks")}</h2>
          {canCreate && (
            <Button
              size="icon-sm"
              aria-label={t("settings.banks.add")}
              title={t("settings.banks.add")}
              onClick={() => setConnecting(true)}
            >
              <Plus />
            </Button>
          )}
        </div>
        {bank.connections.length === 0 && (
          <p className="text-muted-foreground px-1 py-6 text-center text-sm">{t("settings.banks.empty")}</p>
        )}
        <ul className="grid gap-1">
          {bank.connections.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                aria-current={current?.id === c.id}
                onClick={() => setSelectedId(c.id)}
                className="hover:bg-muted aria-[current=true]:bg-primary/10 flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left"
              >
                <BankLogo bankId={c.bankId} className="size-8" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{name(c.bankId)}</span>
                  <span className="text-muted-foreground text-xs">
                    {t("settings.banks.accounts", { count: accountsOf(bank, c.id).length })}
                  </span>
                </span>
                {c.status !== "synced" && <TriangleAlert className="size-4 text-amber-500" />}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {current && (
        <section className="grid gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <BankLogo bankId={current.bankId} className="size-10" />
            <h2 className="flex-1 text-lg font-semibold">{name(current.bankId)}</h2>
            {canUpdate && (
              <Button
                variant="outline"
                size="sm"
                disabled={bank.syncing.has(current.id)}
                onClick={() => void bank.sync(current.id)}
              >
                <RefreshCw className={cn(bank.syncing.has(current.id) && "animate-spin")} />
                {current.status === "reconnect" ? t("settings.banks.reconnect") : t("page.syncNow")}
              </Button>
            )}
            {canDelete && (
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setRemoving(true)}>
                <Trash2 /> {t("settings.banks.remove")}
              </Button>
            )}
          </div>
          {current.status === "reconnect" && (
            <Alert variant="warning">
              <TriangleAlert />
              <AlertDescription>{t("settings.banks.reconnectHint")}</AlertDescription>
            </Alert>
          )}
          <SwitchField
            side="end"
            label={t("settings.banks.sync")}
            checked={current.sync}
            disabled={!canUpdate}
            onCheckedChange={(sync) => bank.setSync(current.id, sync)}
            className="bg-card rounded-xl border px-4 py-3 font-medium"
          />
          <ul className="bg-card divide-y rounded-xl border">
            {accountsOf(bank, current.id).map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{a.name}</span>
                  <span className="text-muted-foreground text-xs">
                    {t(`kinds.${a.kind}`)} · •• {a.last4} ·{" "}
                    {t("settings.banks.lastSync", { when: when(current.lastSync) })}
                  </span>
                </span>
                <span className="text-sm font-semibold tabular-nums">{money(a.balance, a.currency)}</span>
                <StatusBadge tone={STATUS[current.status].tone} icon={STATUS[current.status].icon}>
                  {t(`status.${current.status}`)}
                </StatusBadge>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConnectBankDialog open={connecting} onOpenChange={setConnecting} />
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={t("settings.banks.removeTitle", { bank: current ? name(current.bankId) : "" })}
        description={t("settings.banks.removeText")}
        cancelLabel={t("payment.cancel")}
        confirmLabel={t("settings.banks.remove")}
        destructive
        onConfirm={() => {
          if (!current) return;
          bank.disconnect(current.id);
          setSelectedId(null);
          toast.success(t("settings.banks.removed", { bank: name(current.bankId) }));
        }}
      />
    </div>
  );
}
