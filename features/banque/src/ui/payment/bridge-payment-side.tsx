"use client";

import { Check, CheckCircle2, Info, Landmark, Loader2, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { localDay } from "@casier/core/dates";
import { isValidIban, maskIban } from "@casier/core/iban";
import { Alert, AlertDescription } from "@casier/ui/components/alert";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@casier/ui/components/input-otp";
import { Label } from "@casier/ui/components/label";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useBanque } from "../../application/use-banque";
import { type BridgeStep, DEMO_SCA_CODE, useBridgePayment } from "../../application/use-bridge-payment";
import { type Bank, payableAccounts } from "../../domain/bank";
import { ibanOf } from "../../domain/iban";
import { type InvoiceSummary, MOTIF_MAX, motifOf, type PaymentRecord, remainingOf } from "../../domain/payment";
import { BankLogo } from "../bank-logo";
import { BankSearch, Connecting } from "../connect-bank";
import { IbanInput } from "../iban-input";
import { useMoney } from "../use-money";
import { InvoiceSummaryCard } from "./invoice-summary";
import { SideFrame } from "./side-frame";

type View = "form" | "bank" | "iban";

/**
 * Panneau « Payer la facture » : virement initié par Bridge (simulé). Motif, compte à débiter, IBAN du fournisseur
 * (ajout sur place, contrôle de la clé), puis redirection vers la banque, authentification forte et exécution. Une
 * banque ou un IBAN manquant s'ajoute sans quitter le panneau.
 */
export function BridgePaymentSide({
  invoice,
  onBack,
  onPaid,
  onDirtyChange,
}: {
  invoice: InvoiceSummary;
  onBack: () => void;
  /** Enregistre le paiement sur la facture (écran des fichiers). */
  onPaid: (payment: PaymentRecord) => Promise<unknown>;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const { t } = useTranslation("banque");
  const { money } = useMoney();
  const bank = useBanque();
  const flow = useBridgePayment(invoice, onPaid);
  const today = localDay(new Date());
  const amount = remainingOf(invoice);
  const accounts = payableAccounts(bank.accounts);

  const [view, setView] = useState<View>("form");
  const [motif, setMotif] = useState(() => motifOf(invoice));
  const [accountId, setAccountId] = useState(
    () => accounts.find((a) => a.id === bank.settings.defaultAccountId)?.id ?? accounts[0]?.id ?? "",
  );
  const saved = ibanOf(bank.ibans, invoice.party);
  const account = accounts.find((a) => a.id === accountId);
  const insufficient = account ? account.balance < amount : false;
  const busy = flow.step !== "form" && flow.step !== "done";

  // Pendant le virement, quitter le panneau ferait perdre le paiement en cours.
  useEffect(() => onDirtyChange?.(busy), [busy, onDirtyChange]);

  if (view === "bank")
    return (
      <AddBank
        invoice={invoice}
        onCancel={() => setView("form")}
        onConnect={async (b) => {
          const id = await bank.connect(b);
          if (id) setAccountId(id);
          setView("form");
        }}
      />
    );
  if (view === "iban")
    return (
      <AddIban
        invoice={invoice}
        initial={saved?.iban ?? ""}
        onCancel={() => setView("form")}
        onSave={(iban) => {
          bank.saveIban(invoice.party, iban);
          setView("form");
        }}
      />
    );

  if (flow.step !== "form")
    return (
      <SideFrame
        title={t("payment.bridge.title")}
        secure
        footer={
          flow.step === "done" ? (
            <Button onClick={onBack}>{t("payment.bridge.backToInvoice")}</Button>
          ) : flow.step === "sca" ? (
            <Button variant="outline" onClick={flow.cancel}>
              {t("payment.cancel")}
            </Button>
          ) : undefined
        }
      >
        <Stepper step={flow.step} />
        <FlowStep step={flow.step} invoice={invoice} amount={flow.order?.amount ?? amount} flow={flow} />
      </SideFrame>
    );

  const ready = Boolean(account && saved && motif.trim() && !insufficient && amount > 0);
  return (
    <SideFrame
      title={t("payment.bridge.title")}
      onBack={onBack}
      secure
      footer={
        <>
          <Button variant="outline" onClick={onBack}>
            {t("payment.cancel")}
          </Button>
          <Button
            disabled={!ready}
            onClick={() =>
              account &&
              saved &&
              void flow.start({ accountId: account.id, amount, motif: motif.trim(), iban: saved.iban })
            }
          >
            {t("payment.bridge.pay", { amount: money(amount) })}
          </Button>
        </>
      }
    >
      <InvoiceSummaryCard invoice={invoice} today={today} />

      <div className="grid gap-1.5">
        <Label htmlFor="bridge-motif">
          {t("payment.bridge.motif")} <span className="text-destructive">*</span>
        </Label>
        <Input
          id="bridge-motif"
          value={motif}
          maxLength={MOTIF_MAX}
          onChange={(e) => setMotif(e.target.value)}
          aria-invalid={!motif.trim() || undefined}
        />
        <p className="text-muted-foreground text-right text-xs tabular-nums">
          {motif.length}/{MOTIF_MAX}
        </p>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">{t("payment.bridge.account")}</legend>
        {accounts.length === 0 && <p className="text-muted-foreground text-sm">{t("payment.bridge.noAccount")}</p>}
        <div role="radiogroup" aria-label={t("payment.bridge.account")} className="grid gap-2">
          {accounts.map((a) => {
            const bankId = bank.connections.find((c) => c.id === a.connectionId)?.bankId ?? "";
            const checked = a.id === accountId;
            return (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => setAccountId(a.id)}
                className={cn("flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition", {
                  "border-primary bg-primary/5 ring-primary/20 ring-2": checked,
                  "hover:bg-muted/50": !checked,
                })}
              >
                <BankLogo bankId={bankId} className="size-8" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {a.name} · •• {a.last4}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {t("payment.bridge.balance", { amount: money(a.balance, a.currency) })}
                  </span>
                </span>
                {checked && <Check className="text-primary size-4" />}
              </button>
            );
          })}
        </div>
        {insufficient && <p className="text-destructive text-xs">{t("payment.bridge.insufficient")}</p>}
        <Button variant="link" size="sm" className="justify-self-end" onClick={() => setView("bank")}>
          <Plus /> {t("payment.bridge.addBank")}
        </Button>
      </fieldset>

      <div className="grid gap-2">
        <p className="text-sm font-medium">{t("payment.bridge.iban")}</p>
        {saved ? (
          <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
            <Landmark className="text-muted-foreground size-4" />
            <code className="flex-1 text-sm tracking-wide">{maskIban(saved.iban)}</code>
            <Button variant="ghost" size="sm" onClick={() => setView("iban")}>
              {t("payment.bridge.changeIban")}
            </Button>
          </div>
        ) : (
          <Button variant="outline" className="rounded-full" onClick={() => setView("iban")}>
            <Plus /> {t("payment.bridge.addIban")}
          </Button>
        )}
      </div>
    </SideFrame>
  );
}

/** En-tête compact des étapes d'ajout : facture et montant. */
function ToPay({ invoice }: { invoice: InvoiceSummary }) {
  const { t } = useTranslation("banque");
  const { money } = useMoney();
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="font-medium">{t("payment.bridge.toPay")}</p>
        {invoice.number && <p className="text-muted-foreground text-xs">N° {invoice.number}</p>}
      </div>
      <div className="text-right">
        <p className="text-muted-foreground text-xs">{t("payment.total")}</p>
        <p className="font-semibold tabular-nums">{money(invoice.total)}</p>
      </div>
    </div>
  );
}

function AddBank({
  invoice,
  onCancel,
  onConnect,
}: {
  invoice: InvoiceSummary;
  onCancel: () => void;
  onConnect: (b: Bank) => Promise<void>;
}) {
  const { t } = useTranslation("banque");
  const [bank, setBank] = useState<Bank | null>(null);
  const [connecting, setConnecting] = useState(false);
  return (
    <SideFrame
      title={t("payment.bridge.addBank")}
      onBack={onCancel}
      backDisabled={connecting}
      secure
      footer={
        <>
          <Button variant="ghost" disabled={connecting} onClick={onCancel}>
            {t("payment.back")}
          </Button>
          <Button
            disabled={!bank || connecting}
            onClick={async () => {
              if (!bank) return;
              setConnecting(true);
              await onConnect(bank);
            }}
          >
            {t("connect.save")}
          </Button>
        </>
      }
    >
      <ToPay invoice={invoice} />
      {connecting && bank ? (
        <Connecting bank={bank} />
      ) : (
        <BankSearch selected={bank} onSelect={setBank} className="h-[min(60dvh,520px)]" />
      )}
    </SideFrame>
  );
}

function AddIban({
  invoice,
  initial,
  onCancel,
  onSave,
}: {
  invoice: InvoiceSummary;
  initial: string;
  onCancel: () => void;
  onSave: (iban: string) => void;
}) {
  const { t } = useTranslation("banque");
  const [iban, setIban] = useState(initial);
  const [tried, setTried] = useState(false);
  const valid = isValidIban(iban);
  return (
    <SideFrame
      title={t("payment.bridge.iban")}
      onBack={onCancel}
      secure
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            {t("payment.back")}
          </Button>
          <Button
            onClick={() => {
              setTried(true);
              if (valid) onSave(iban);
            }}
          >
            {t("payment.bridge.saveIban")}
          </Button>
        </>
      }
    >
      <ToPay invoice={invoice} />
      <Alert>
        <Info />
        <AlertDescription>{t("payment.bridge.ibanAlert")}</AlertDescription>
      </Alert>
      <div className="grid gap-1.5">
        <Label htmlFor="bridge-iban">{t("payment.bridge.ibanLabel", { party: invoice.party })}</Label>
        <IbanInput id="bridge-iban" value={iban} onChange={setIban} invalid={tried && !valid} />
        {tried && !valid && <p className="text-destructive text-xs">{t("payment.bridge.ibanInvalid")}</p>}
      </div>
    </SideFrame>
  );
}

const STEPS = ["connect", "auth", "execute"] as const;
const STEP_INDEX: Record<Exclude<BridgeStep, "form">, number> = { redirect: 0, sca: 1, processing: 2, done: 3 };

/** Progression : connexion à la banque, authentification, paiement. */
function Stepper({ step }: { step: Exclude<BridgeStep, "form"> }) {
  const { t } = useTranslation("banque");
  const current = STEP_INDEX[step];
  return (
    <ol className="grid grid-cols-3 gap-2">
      {STEPS.map((s, i) => (
        <li key={s} className="grid gap-1.5">
          <span
            className={cn("h-1 rounded-full transition-colors duration-500", {
              "bg-primary": i < current,
              "bg-primary/50 animate-pulse": i >= current && i === current,
              "bg-muted": i >= current && i !== current,
            })}
          />
          <span
            className={cn("text-xs", {
              "text-foreground font-medium": i <= current,
              "text-muted-foreground": i > current,
            })}
          >
            {t(`payment.bridge.steps.${s}`)}
          </span>
        </li>
      ))}
    </ol>
  );
}

function FlowStep({
  step,
  invoice,
  amount,
  flow,
}: {
  step: Exclude<BridgeStep, "form">;
  invoice: InvoiceSummary;
  amount: number;
  flow: ReturnType<typeof useBridgePayment>;
}) {
  const { t } = useTranslation("banque");
  const { money } = useMoney();
  const [code, setCode] = useState("");

  if (step === "sca")
    return (
      <form
        className="grid justify-items-center gap-4 py-6 text-center"
        onSubmit={(e) => {
          e.preventDefault();
          void flow.confirm(code);
        }}
      >
        <p className="text-lg font-semibold">{t("payment.bridge.sca")}</p>
        <p className="text-muted-foreground text-sm">{t("payment.bridge.scaHint")}</p>
        <InputOTP
          maxLength={6}
          pattern="^\d+$"
          value={code}
          onChange={setCode}
          autoFocus
          aria-label={t("payment.bridge.sca")}
        >
          <InputOTPGroup>
            {Array.from({ length: 6 }, (_, i) => (
              <InputOTPSlot key={i} index={i} aria-invalid={flow.scaError || undefined} />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {flow.scaError && <p className="text-destructive text-sm">{t("payment.bridge.scaInvalid")}</p>}
        <p className="bg-muted text-muted-foreground rounded-md px-2 py-1 text-xs">
          {t("payment.bridge.scaDemo", { code: DEMO_SCA_CODE })}
        </p>
        <Button type="submit" disabled={code.length < 6}>
          {t("payment.bridge.confirm")}
        </Button>
      </form>
    );

  if (step === "done")
    return (
      <div className="grid justify-items-center gap-3 py-10 text-center">
        <span className="animate-in zoom-in-50 grid size-16 place-items-center rounded-full bg-emerald-500/12 duration-300">
          <CheckCircle2 className="size-9 text-emerald-500" />
        </span>
        <p className="text-lg font-semibold">{t("payment.bridge.done")}</p>
        <p className="text-muted-foreground max-w-72 text-sm">
          {t("payment.bridge.doneHint", { amount: money(amount), party: invoice.party })}
        </p>
      </div>
    );

  const redirect = step === "redirect";
  return (
    <div className="grid justify-items-center gap-3 py-10 text-center">
      <Loader2 className="text-primary size-10 animate-spin" />
      <p className="text-lg font-semibold">
        {redirect ? t("payment.bridge.redirect") : t("payment.bridge.processing")}
      </p>
      <p className="text-muted-foreground max-w-72 text-sm">
        {redirect ? t("payment.bridge.redirectHint") : t("payment.bridge.processingHint", { amount: money(amount) })}
      </p>
    </div>
  );
}
