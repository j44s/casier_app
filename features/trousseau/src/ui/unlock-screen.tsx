"use client";

import { AlertTriangle, Lock, LockOpen, ShieldAlert, Timer } from "lucide-react";
import { useState } from "react";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { CODE_LENGTH, type LockReason, MAX_ATTEMPTS, SESSION_MINUTES, type VerifyResult } from "../domain/security";
import { CodeRing, PinInput } from "./pin-input";

/** Écran « Code de sécurité » : déverrouille le trousseau, 3 essais avant blocage. */
export function UnlockScreen({
  reason,
  attemptsLeft,
  verify,
  onForgot,
}: {
  reason: LockReason;
  attemptsLeft: number;
  verify: (code: string) => Promise<VerifyResult>;
  onForgot: () => void;
}) {
  const { t } = useTranslation(["trousseau", "common"]);
  const [value, setValue] = useState("");
  const [reveal, setReveal] = useState(false);
  const [status, setStatus] = useState<"idle" | "checking" | "error" | "success">("idle");
  const [errorKey, setErrorKey] = useState(0);
  const blocked = attemptsLeft === 0;

  const submit = async (code: string) => {
    if (status === "checking" || code.length !== CODE_LENGTH) return;
    setStatus("checking");
    const result = await verify(code);
    if (result === "ok") {
      // Petit temps pour voir le cadenas s'ouvrir avant d'afficher le trousseau.
      setStatus("success");
      return;
    }
    setStatus("error");
    setErrorKey((k) => k + 1);
    setValue("");
  };

  const ringState = blocked ? "blocked" : status === "success" ? "success" : status === "error" ? "error" : "idle";

  return (
    <div className="grid justify-items-center gap-6 text-center">
      <CodeRing filled={value.length} state={ringState}>
        {status === "success" ? (
          <LockOpen className="animate-in zoom-in-75 size-8 duration-300" />
        ) : blocked ? (
          <ShieldAlert className="size-8" />
        ) : (
          <Lock className="size-8" />
        )}
      </CodeRing>

      <div>
        <h2 className="text-2xl font-bold tracking-tight">{blocked ? t("unlock.blockedTitle") : t("unlock.title")}</h2>
        <p className="text-muted-foreground mt-1.5 max-w-md text-sm">
          {blocked ? t("unlock.blockedText", { attempts: MAX_ATTEMPTS }) : t("unlock.text", { length: CODE_LENGTH })}
        </p>
      </div>

      {reason === "expired" && !blocked && (
        <div className="flex max-w-md items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-left text-sm">
          <Timer className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>
            <span className="font-medium">{t("unlock.expired", { minutes: SESSION_MINUTES })}</span>{" "}
            <span className="text-muted-foreground">{t("unlock.expiredText")}</span>
          </p>
        </div>
      )}

      {blocked ? (
        <Button size="lg" onClick={onForgot}>
          {t("unlock.reset")}
        </Button>
      ) : (
        <form
          className="grid justify-items-center gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(value);
          }}
        >
          <PinInput
            label={t("unlock.label")}
            value={value}
            onChange={(v) => {
              setValue(v);
              if (status === "error") setStatus("idle");
            }}
            onComplete={(code) => void submit(code)}
            reveal={reveal}
            onRevealChange={setReveal}
            state={status === "error" ? "error" : status === "success" ? "success" : "idle"}
            errorKey={errorKey}
            disabled={status === "checking" || status === "success"}
            autoFocus
          />
          <p
            role="alert"
            className={cn("flex min-h-5 items-center gap-1.5 text-sm", {
              "text-destructive": status === "error",
              "text-muted-foreground": status !== "error",
            })}
          >
            {status === "error" && (
              <>
                <AlertTriangle className="size-4" />
                {t("unlock.wrong", { count: attemptsLeft })}
              </>
            )}
            {status === "success" && t("unlock.unlocked")}
          </p>
          <Button
            type="submit"
            className="w-64"
            disabled={value.length !== CODE_LENGTH || status === "checking" || status === "success"}
          >
            {t("common:actions.validate")}
          </Button>
        </form>
      )}

      {!blocked && (
        <Button variant="link" onClick={onForgot}>
          {t("unlock.forgot")}
        </Button>
      )}
    </div>
  );
}
