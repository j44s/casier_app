"use client";

import { Check, KeyRound, ShieldCheck, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { CODE_LENGTH, CODE_RULES, SESSION_MINUTES, weakCodeReason } from "../domain/security";
import { CodeRing, PinInput } from "./pin-input";

/**
 * Choix d'un code de sécurité en deux temps : saisie, puis confirmation.
 * Les règles se valident en direct ; un code trop facile ou une confirmation différente fait recommencer.
 */
export function CodeSetup({
  onSave,
  compact,
}: {
  onSave: (code: string) => Promise<void> | void;
  /** Dans le parcours de réinitialisation : sans grande icône ni titre. */
  compact?: boolean;
}) {
  const { t } = useTranslation("trousseau");
  const [phase, setPhase] = useState<"choose" | "confirm">("choose");
  const [first, setFirst] = useState("");
  const [value, setValue] = useState("");
  const [reveal, setReveal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);
  const [saving, setSaving] = useState(false);

  const fail = (message: string) => {
    setError(message);
    setErrorKey((k) => k + 1);
    setValue("");
  };

  const submit = async (code: string) => {
    if (phase === "choose") {
      const weak = weakCodeReason(code);
      if (weak) return fail(t(`setup.weak.${weak}`));
      setFirst(code);
      setValue("");
      setError(null);
      setPhase("confirm");
      return;
    }
    if (code !== first) {
      setPhase("choose");
      setFirst("");
      return fail(t("setup.mismatch"));
    }
    setSaving(true);
    await onSave(code);
  };

  const checking = phase === "choose" ? value : first;

  return (
    <div className="grid justify-items-center gap-6">
      {!compact && (
        <>
          <CodeRing filled={value.length} state={error ? "error" : "idle"}>
            <KeyRound className="size-8" />
          </CodeRing>
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight">{t("setup.title")}</h2>
            <p className="text-muted-foreground mt-1.5 max-w-md text-sm">
              {t("setup.text", { length: CODE_LENGTH, minutes: SESSION_MINUTES })}
            </p>
          </div>
        </>
      )}

      {/* Choix puis confirmation : deux pastilles qui indiquent où l'on en est. */}
      <ol className="flex items-center gap-2 text-xs font-medium" aria-label={t("setup.steps")}>
        {(["choose", "confirm"] as const).map((p, i) => {
          const done = p === "choose" && phase === "confirm";
          const active = p === phase;
          return (
            <li key={p} className="flex items-center gap-2">
              {i > 0 && (
                <span className={cn("h-px w-8", { "bg-primary": done || active, "bg-border": !(done || active) })} />
              )}
              <span
                className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors", {
                  "bg-primary/10 text-primary": active,
                  "text-emerald-600": !active && done,
                  "text-muted-foreground": !active && !done,
                })}
              >
                {done ? <Check className="size-3.5" /> : <span className="tabular-nums">{i + 1}.</span>}
                {p === "choose" ? t("setup.choose") : t("setup.confirm")}
              </span>
            </li>
          );
        })}
      </ol>

      <div
        key={phase}
        className="animate-in fade-in-0 slide-in-from-right-4 grid justify-items-center gap-3 duration-300"
      >
        <p className="text-sm font-medium">{phase === "choose" ? t("setup.enterNew") : t("setup.enterAgain")}</p>
        <PinInput
          label={phase === "choose" ? t("setup.newLabel") : t("setup.confirmLabel")}
          value={value}
          onChange={(v) => {
            setValue(v);
            if (error) setError(null);
          }}
          onComplete={(code) => void submit(code)}
          reveal={reveal}
          onRevealChange={setReveal}
          state={error ? "error" : "idle"}
          errorKey={errorKey}
          disabled={saving}
          autoFocus
        />
        <p
          className={cn("min-h-5 text-sm", { "text-destructive": error, "text-muted-foreground": !error })}
          role="alert"
        >
          {error ?? (phase === "confirm" ? t("setup.confirmHint") : "")}
        </p>
      </div>

      {phase === "choose" && (
        <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs" aria-label={t("setup.rules")}>
          {CODE_RULES.map((rule) => {
            const ok = rule.test(checking);
            return (
              <li
                key={rule.id}
                className={cn("flex items-center gap-1.5 transition-colors", {
                  "text-emerald-600 dark:text-emerald-400": ok,
                  "text-muted-foreground": !ok,
                })}
              >
                {ok ? <Check className="size-3.5" /> : <X className="size-3.5 opacity-50" />}
                {t(`setup.rule.${rule.id}`)}
              </li>
            );
          })}
        </ul>
      )}

      {phase === "confirm" && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setPhase("choose");
            setFirst("");
            setValue("");
          }}
        >
          {t("setup.change")}
        </Button>
      )}

      {!compact && (
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <ShieldCheck className="size-3.5" /> {t("setup.neverClear")}
        </p>
      )}
    </div>
  );
}
