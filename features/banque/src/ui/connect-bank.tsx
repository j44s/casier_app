"use client";

import { CheckCircle2, Loader2, Search, ShieldCheck } from "lucide-react";
import { useState } from "react";
import type * as React from "react";
import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@casier/ui/components/dialog";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@casier/ui/components/input-group";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useBanque } from "../application/use-banque";
import { type Bank, searchBanks } from "../domain/bank";
import { BankLogo } from "./bank-logo";

/** Recherche dans le catalogue des banques et choix d'une banque. */
export function BankSearch({
  selected,
  onSelect,
  className,
}: {
  selected: Bank | null;
  onSelect: (b: Bank) => void;
  className?: string;
}) {
  const { t } = useTranslation("banque");
  const [query, setQuery] = useState("");
  const banks = searchBanks(query);
  return (
    <div className={cn("grid min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-2", className)}>
      <InputGroup>
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupInput
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("connect.search")}
          aria-label={t("connect.search")}
        />
      </InputGroup>
      <ul role="listbox" aria-label={t("connect.title")} className="-mx-1 overflow-y-auto px-1">
        {banks.map((b) => (
          <li key={b.id}>
            <button
              type="button"
              role="option"
              aria-selected={selected?.id === b.id}
              onClick={() => onSelect(b)}
              className="hover:bg-muted aria-selected:bg-primary/10 aria-selected:text-primary flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm font-medium"
            >
              <BankLogo bankId={b.id} className="size-8" />
              {b.name}
            </button>
          </li>
        ))}
        {!banks.length && (
          <li className="text-muted-foreground px-2 py-6 text-center text-sm">{t("connect.noBank")}</li>
        )}
      </ul>
    </div>
  );
}

/** Connexion simulée en cours (redirection Bridge vers la banque). */
export function Connecting({ bank }: { bank: Bank }) {
  const { t } = useTranslation("banque");
  return (
    <div className="grid justify-items-center gap-3 py-10 text-center">
      <span className="relative">
        <BankLogo bankId={bank.id} className="size-14 text-base" />
        <Loader2 className="text-primary absolute -right-2 -bottom-2 size-6 animate-spin rounded-full bg-background p-0.5" />
      </span>
      <p className="font-medium">{t("connect.connecting", { bank: bank.name })}</p>
      <p className="text-muted-foreground max-w-72 text-sm">{t("connect.connectingHint")}</p>
    </div>
  );
}

function SecureNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground flex items-center justify-center gap-1.5 text-xs">
      <ShieldCheck className="size-3.5" /> {children}
    </p>
  );
}

/** Fenêtre « Connecter une banque » : recherche, connexion Bridge simulée, confirmation. */
export function ConnectBankDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation("banque");
  const { connect } = useBanque();
  const [bank, setBank] = useState<Bank | null>(null);
  const [step, setStep] = useState<"search" | "connecting" | "done">("search");

  const close = (o: boolean) => {
    if (step === "connecting") return;
    onOpenChange(o);
    if (!o) {
      setStep("search");
      setBank(null);
    }
  };
  const run = async () => {
    if (!bank) return;
    setStep("connecting");
    await connect(bank);
    setStep("done");
    toast.success(t("connect.connected", { bank: bank.name }));
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="grid max-h-[min(640px,90dvh)] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("connect.title")}</DialogTitle>
          <DialogDescription>
            <SecureNote>{t("connect.secure")}</SecureNote>
          </DialogDescription>
        </DialogHeader>
        {step === "search" && <BankSearch selected={bank} onSelect={setBank} className="h-96" />}
        {step === "connecting" && bank && <Connecting bank={bank} />}
        {step === "done" && bank && (
          <div className="grid justify-items-center gap-3 py-10 text-center">
            <CheckCircle2 className="size-12 text-emerald-500" />
            <p className="font-medium">{t("connect.connected", { bank: bank.name })}</p>
          </div>
        )}
        <div className="flex justify-end gap-2">
          {step === "done" ? (
            <Button onClick={() => close(false)}>{t("payment.back")}</Button>
          ) : (
            <>
              <Button variant="outline" disabled={step === "connecting"} onClick={() => close(false)}>
                {t("payment.cancel")}
              </Button>
              <Button disabled={!bank || step === "connecting"} onClick={run}>
                {t("connect.save")}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
