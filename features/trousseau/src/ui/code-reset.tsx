"use client";

import { ArrowLeft, Check, Mail, MailCheck, PartyPopper, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { maskEmail } from "../domain/security";
import { CodeSetup } from "./code-setup";
import { PinInput } from "./pin-input";

/** Étapes de la frise, dans l'ordre (textes : `reset.step.<étape>`). */
const STEPS = ["identify", "code", "done"] as const;
const RESEND_SECONDS = 30;
const MAIL_CODE_MINUTES = 10;

/**
 * Réinitialisation du code oublié ou bloqué, en 3 étapes :
 * 1. un code d'identification est envoyé par e-mail et saisi ici ;
 * 2. l'utilisateur choisit et confirme un nouveau code ;
 * 3. le trousseau s'ouvre.
 * Maquette : aucun e-mail n'est envoyé, le code est affiché dans une notification.
 */
export function CodeReset({
  email,
  onCancel,
  onSave,
  onDone,
}: {
  email: string;
  onCancel: () => void;
  onSave: (code: string) => Promise<void>;
  onDone: () => void;
}) {
  const { t } = useTranslation(["trousseau", "common"]);
  const [step, setStep] = useState(0);
  const [sent, setSent] = useState<{ code: string; at: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);

  useEffect(() => {
    if (!sent) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [sent]);

  const send = () => {
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
    setSent({ code, at: Date.now() });
    setNow(Date.now());
    setValue("");
    setError(null);
    toast.info(t("reset.sent", { email: maskEmail(email) }), {
      description: t("reset.sentDemo", { code }),
      duration: 15_000,
    });
  };

  const check = (code: string) => {
    if (!sent) return;
    if (Date.now() - sent.at > MAIL_CODE_MINUTES * 60_000) {
      setError(t("reset.expired"));
    } else if (code !== sent.code) {
      setError(t("reset.wrong"));
    } else {
      setError(null);
      setStep(1);
      return;
    }
    setErrorKey((k) => k + 1);
    setValue("");
  };

  const wait = sent ? Math.max(0, RESEND_SECONDS - Math.floor((now - sent.at) / 1000)) : 0;

  return (
    <div className="grid gap-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight">{t("reset.title")}</h2>
        <p className="text-muted-foreground mt-1.5 text-sm">{t("reset.text")}</p>
      </div>

      {/* Frise des étapes : la ligne se remplit à mesure qu'on avance. */}
      <ol className="relative mx-auto grid w-full max-w-2xl grid-cols-3" aria-label={t("reset.steps")}>
        <span aria-hidden className="bg-border absolute top-4 right-[16.66%] left-[16.66%] h-0.5 rounded-full" />
        <span
          aria-hidden
          className="bg-primary absolute top-4 left-[16.66%] h-0.5 rounded-full transition-[width] duration-500"
          style={{ width: `${(step / 2) * 66.66}%` }}
        />
        {STEPS.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li
              key={s}
              className="relative grid justify-items-center gap-2 text-center"
              aria-current={active ? "step" : undefined}
            >
              <span
                className={cn(
                  "ring-background z-[1] grid size-8 place-items-center rounded-full text-sm font-semibold ring-4 transition-colors duration-300",
                  {
                    "bg-emerald-500 text-white": done,
                    "bg-primary text-primary-foreground": !done && active,
                    "bg-muted text-muted-foreground": !done && !active,
                  },
                )}
              >
                {done ? <Check className="size-4" /> : i + 1}
              </span>
              <span className="grid">
                <span className={cn("text-sm font-semibold", !active && !done && "text-muted-foreground")}>
                  {t(`reset.step.${s}.title`)}
                </span>
                <span className="text-muted-foreground text-xs">{t(`reset.step.${s}.text`)}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div key={step} className="animate-in fade-in-0 slide-in-from-right-6 duration-300">
        {step === 0 && (
          <div className="grid justify-items-center gap-5 text-center">
            <span className="bg-primary/10 text-primary grid size-16 place-items-center rounded-2xl">
              {sent ? <MailCheck className="size-7" /> : <Mail className="size-7" />}
            </span>
            {!sent ? (
              <>
                <p className="text-muted-foreground max-w-md text-sm">
                  {t("reset.willSendTo")} <span className="text-foreground font-medium">{maskEmail(email)}</span>.{" "}
                  {t("reset.validFor", { minutes: MAIL_CODE_MINUTES })}
                </p>
                <Button size="lg" onClick={send}>
                  <Mail /> {t("reset.send")}
                </Button>
              </>
            ) : (
              <>
                <p className="text-muted-foreground max-w-md text-sm">
                  {t("reset.enterSentTo")} <span className="text-foreground font-medium">{maskEmail(email)}</span>.
                </p>
                <PinInput
                  label={t("reset.label")}
                  value={value}
                  onChange={(v) => {
                    setValue(v);
                    if (error) setError(null);
                  }}
                  onComplete={check}
                  reveal
                  state={error ? "error" : "idle"}
                  errorKey={errorKey}
                  autoFocus
                />
                <p
                  role="alert"
                  className={cn("min-h-5 text-sm", { "text-destructive": error, "text-muted-foreground": !error })}
                >
                  {error ?? t("reset.spam")}
                </p>
                <Button variant="ghost" size="sm" onClick={send} disabled={wait > 0}>
                  <RotateCw /> {wait > 0 ? t("reset.resendIn", { seconds: wait }) : t("reset.resend")}
                </Button>
              </>
            )}
          </div>
        )}

        {step === 1 && (
          <CodeSetup
            compact
            onSave={async (code) => {
              await onSave(code);
              setStep(2);
            }}
          />
        )}

        {step === 2 && (
          <div className="grid justify-items-center gap-4 text-center">
            <span className="grid size-16 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <PartyPopper className="animate-in zoom-in-50 size-7 duration-500" />
            </span>
            <div>
              <p className="text-lg font-semibold">{t("reset.saved")}</p>
              <p className="text-muted-foreground mt-1 text-sm">{t("reset.savedText")}</p>
            </div>
            <Button size="lg" onClick={onDone}>
              {t("reset.open")}
            </Button>
          </div>
        )}
      </div>

      {step < 2 && (
        <Button variant="ghost" className="justify-self-center" onClick={onCancel}>
          <ArrowLeft /> {t("reset.back")}
        </Button>
      )}
    </div>
  );
}
