"use client";

import {
  Check,
  Copy,
  Download,
  KeyRound,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Smartphone,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { Checkbox } from "@casier/ui/components/checkbox";
import { ConfirmDialog } from "@casier/ui/custom/confirm-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@casier/ui/components/dialog";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@casier/ui/components/input-otp";
import { intlLocale } from "@casier/core/i18n";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { downloadBlob } from "@casier/ui/lib/download";
import { cn } from "@casier/ui/lib/utils";

import { useTwoFactor } from "../application/use-two-factor";
import { generateBackupCodes, generateSecret, type TwoFactorMethod } from "../domain/two-factor";

const DIGITS_ONLY = "^\\d+$";

/** Numéro masqué : « +33 6 •• •• •• 78 ». */
const maskPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  return digits.length < 4 ? phone : `${phone.slice(0, 5)} •• •• •• ${digits.slice(-2)}`;
};

/**
 * QR code d'illustration (non scannable) : motifs de repérage aux trois coins,
 * modules tirés de la clé pour qu'il change avec elle.
 */
function FakeQr({ seed }: { seed: string }) {
  const { t } = useTranslation(["profil", "common"]);
  const size = 25;
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const next = () => ((h = Math.imul(h ^ (h >>> 13), 1274126177)) >>> 0) / 2 ** 32;
    const finder = (x: number, y: number) => {
      for (const [ox, oy] of [
        [0, 0],
        [size - 7, 0],
        [0, size - 7],
      ] as const) {
        const dx = x - ox;
        const dy = y - oy;
        if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) {
          if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return false; // marge blanche
          return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
        }
      }
      return null;
    };
    const out: [number, number][] = [];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const f = finder(x, y);
        if (f ?? next() < 0.5) out.push([x, y]);
      }
    return out;
  }, [seed]);
  return (
    <svg
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      className="size-40 rounded-lg bg-white"
      role="img"
      aria-label={t("twoFactor.qr")}
    >
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill="#111" />
      ))}
    </svg>
  );
}

function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useTranslation(["profil", "common"]);
  return (
    <InputOTP
      maxLength={6}
      pattern={DIGITS_ONLY}
      value={value}
      onChange={onChange}
      autoFocus
      aria-label={t("twoFactor.code")}
    >
      <InputOTPGroup>
        <InputOTPSlot index={0} />
        <InputOTPSlot index={1} />
        <InputOTPSlot index={2} />
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        <InputOTPSlot index={3} />
        <InputOTPSlot index={4} />
        <InputOTPSlot index={5} />
      </InputOTPGroup>
    </InputOTP>
  );
}

/** Liste des codes de secours, avec copie et téléchargement. */
function BackupCodes({ codes }: { codes: string[] }) {
  const { t } = useTranslation(["profil", "common"]);
  const text = codes.join("\n");
  return (
    <div className="grid gap-3">
      <ul className="bg-muted/50 grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-lg border p-4 font-mono text-sm tabular-nums">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            void navigator.clipboard?.writeText(text);
            toast.success(t("twoFactor.codesCopied"));
          }}
        >
          <Copy /> {t("common:actions.copy")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            downloadBlob(
              new Blob([`${t("twoFactor.fileHeader")}\n\n${text}\n`], { type: "text/plain" }),
              t("twoFactor.fileName"),
            );
          }}
        >
          <Download /> {t("twoFactor.downloadTxt")}
        </Button>
      </div>
    </div>
  );
}

type Step = "method" | "verify" | "codes";

/** Assistant d'activation : méthode → vérification d'un code → codes de secours. */
function SetupDialog({
  open,
  onOpenChange,
  phone,
  onEnabled,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phone: string;
  onEnabled: (method: TwoFactorMethod, codes: string[]) => void;
}) {
  const { t } = useTranslation(["profil", "common"]);
  const [step, setStep] = useState<Step>("method");
  const [method, setMethod] = useState<TwoFactorMethod>("app");
  const [code, setCode] = useState("");
  const [saved, setSaved] = useState(false);
  // Nouvelle clé et nouveaux codes à chaque ouverture.
  const [secret, setSecret] = useState(generateSecret);
  const [codes, setCodes] = useState(generateBackupCodes);
  const hasPhone = phone.replace(/\D/g, "").length >= 6;

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setStep("method");
      setMethod("app");
      setCode("");
      setSaved(false);
      setSecret(generateSecret());
      setCodes(generateBackupCodes());
    }
  };

  const methods: {
    value: TwoFactorMethod;
    title: string;
    text: string;
    icon: typeof Smartphone;
    disabled?: boolean;
  }[] = [
    {
      value: "app",
      title: t("twoFactor.appMethod"),
      text: t("twoFactor.appText"),
      icon: Smartphone,
    },
    {
      value: "sms",
      title: t("twoFactor.sms"),
      text: hasPhone ? t("twoFactor.smsText", { phone: maskPhone(phone) }) : t("twoFactor.smsNeedsPhone"),
      icon: MessageSquare,
      disabled: !hasPhone,
    },
  ];

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <div className="grid gap-1">
          <DialogTitle>{t("twoFactor.setupTitle")}</DialogTitle>
          <DialogDescription>
            {t("twoFactor.step", {
              step: step === "method" ? 1 : step === "verify" ? 2 : 3,
              name: t(`twoFactor.steps.${step}`),
            })}
          </DialogDescription>
        </div>

        {step === "method" && (
          <div role="radiogroup" aria-label={t("twoFactor.method")} className="grid gap-2">
            {methods.map((item) => (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={method === item.value}
                disabled={item.disabled}
                onClick={() => setMethod(item.value)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors disabled:opacity-50",
                  {
                    "border-primary bg-primary/5 ring-primary/30 ring-2": method === item.value,
                    "hover:border-foreground/25": method !== item.value,
                  },
                )}
              >
                <span className="bg-muted grid size-9 shrink-0 place-items-center rounded-lg">
                  <item.icon className="size-4" />
                </span>
                <span className="grid gap-0.5">
                  <span className="text-sm font-medium">{item.title}</span>
                  <span className="text-muted-foreground text-xs">{item.text}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {step === "verify" && (
          <div className="grid justify-items-center gap-4 text-center">
            {method === "app" ? (
              <>
                <p className="text-muted-foreground text-sm">{t("twoFactor.scan")}</p>
                <FakeQr seed={secret} />
                <button
                  type="button"
                  className="bg-muted hover:bg-muted/70 inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 font-mono text-xs"
                  onClick={() => {
                    void navigator.clipboard?.writeText(secret.replace(/ /g, ""));
                    toast.success(t("twoFactor.keyCopied"));
                  }}
                  aria-label={t("twoFactor.copyKey")}
                >
                  {secret}
                  <Copy className="size-3.5 shrink-0" />
                </button>
                <p className="text-sm">{t("twoFactor.enterCode")}</p>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">
                {t("twoFactor.smsSent")} <span className="text-foreground">{maskPhone(phone)}</span>.
              </p>
            )}
            <CodeInput value={code} onChange={setCode} />
            <p className="text-muted-foreground text-xs">{t("twoFactor.demo")}</p>
          </div>
        )}

        {step === "codes" && (
          <div className="grid gap-4">
            <p className="text-muted-foreground text-sm">{t("twoFactor.keepCodes", { context: method })}</p>
            <BackupCodes codes={codes} />
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={saved} onCheckedChange={(v) => setSaved(Boolean(v))} />
              {t("twoFactor.codesKept")}
            </label>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => (step === "verify" ? setStep("method") : close(false))}>
            {step === "verify" ? t("common:actions.back") : t("common:actions.cancel")}
          </Button>
          {step === "method" && <Button onClick={() => setStep("verify")}>{t("twoFactor.continue")}</Button>}
          {step === "verify" && (
            <Button disabled={code.length < 6} onClick={() => setStep("codes")}>
              {t("twoFactor.verify")}
            </Button>
          )}
          {step === "codes" && (
            <Button
              disabled={!saved}
              onClick={() => {
                onEnabled(method, codes);
                close(false);
              }}
            >
              <Check /> {t("twoFactor.enable")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Section « Double authentification » de Mon profil. */
export function TwoFactorSection({ phone }: { phone: string }) {
  const { t } = useTranslation(["profil", "common"]);
  const locale = useLocale();
  const { state, enable, disable, setBackupCodes } = useTwoFactor();
  const [setupOpen, setSetupOpen] = useState(false);
  const [disableOpen, setDisableOpen] = useState(false);
  const [newCodes, setNewCodes] = useState<string[] | null>(null);

  return (
    <section className="bg-card grid gap-5 rounded-2xl border p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            {t("twoFactor.title")}
            <span
              className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", {
                "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400": state,
                "bg-amber-500/15 text-amber-700 dark:text-amber-300": !state,
              })}
            >
              {state ? t("twoFactor.enabled") : t("twoFactor.disabled")}
            </span>
          </h2>
          <p className="text-muted-foreground text-sm">{t("twoFactor.description")}</p>
        </div>
        {!state && (
          <Button onClick={() => setSetupOpen(true)}>
            <ShieldCheck /> {t("twoFactor.enable")}
          </Button>
        )}
      </div>

      {state && (
        <div className="divide-y">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
            <div>
              <p className="text-sm font-medium">{t("twoFactor.method")}</p>
              <p className="text-muted-foreground text-xs">
                {state.method === "app" ? t("twoFactor.appMethod") : t("twoFactor.smsTo", { phone: maskPhone(phone) })}{" "}
                · {t("twoFactor.enabledOn", { date: new Date(state.enabledAt).toLocaleDateString(intlLocale(locale)) })}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setDisableOpen(true)}>
              <ShieldOff /> {t("twoFactor.disable")}
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-medium">
                <KeyRound className="size-3.5" /> {t("twoFactor.backupCodes")}
              </p>
              <p
                className={cn("text-xs", {
                  "text-amber-700 dark:text-amber-300": state.backupCodes.length <= 3,
                  "text-muted-foreground": state.backupCodes.length > 3,
                })}
              >
                {t("twoFactor.remaining", { count: state.backupCodes.length })}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const codes = generateBackupCodes();
                setBackupCodes(codes);
                setNewCodes(codes);
              }}
            >
              <RefreshCw /> {t("twoFactor.regenerate")}
            </Button>
          </div>
        </div>
      )}

      <SetupDialog
        open={setupOpen}
        onOpenChange={setSetupOpen}
        phone={phone}
        onEnabled={(method, codes) => {
          enable(method, codes);
          toast.success(t("twoFactor.enabledToast"));
        }}
      />

      {/* nouveaux codes : les anciens ne fonctionnent plus */}
      <Dialog open={newCodes !== null} onOpenChange={(o) => !o && setNewCodes(null)}>
        <DialogContent className="sm:max-w-md">
          <div className="grid gap-1">
            <DialogTitle>{t("twoFactor.newCodesTitle")}</DialogTitle>
            <DialogDescription>{t("twoFactor.newCodesDescription")}</DialogDescription>
          </div>
          {newCodes && <BackupCodes codes={newCodes} />}
          <DialogFooter>
            <Button onClick={() => setNewCodes(null)}>{t("common:actions.done")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={disableOpen}
        onOpenChange={setDisableOpen}
        title={t("twoFactor.disableTitle")}
        description={t("twoFactor.disableDescription")}
        confirmLabel={t("twoFactor.disable")}
        destructive
        onConfirm={() => {
          disable();
          toast.success(t("twoFactor.disabledToast"));
        }}
      />
    </section>
  );
}
