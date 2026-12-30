"use client";

import { Eye, EyeOff } from "lucide-react";
import { Fragment, useEffect, useRef } from "react";

import { Button } from "@casier/ui/components/button";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@casier/ui/components/input-otp";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { CODE_LENGTH } from "../domain/security";

const DIGITS_ONLY = "^\\d+$";

/**
 * Saisie d'un code à 6 chiffres (« 12 – 34 – 56 »), basée sur le composant InputOTP de shadcn/ui :
 * avance automatique, Retour arrière, collage d'un code complet et codes proposés par le téléphone sont gérés par lui.
 * `onComplete` est appelé dès que les 6 chiffres sont saisis. Changer `errorKey` fait trembler les cases.
 */
export function PinInput({
  value,
  onChange,
  onComplete,
  reveal,
  onRevealChange,
  state = "idle",
  errorKey = 0,
  disabled,
  autoFocus,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  reveal: boolean;
  onRevealChange?: (reveal: boolean) => void;
  state?: "idle" | "error" | "success";
  errorKey?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  label: string;
}) {
  const { t } = useTranslation("trousseau");
  const input = useRef<HTMLInputElement>(null);
  const row = useRef<HTMLDivElement>(null);

  // Code refusé : les cases tremblent, puis la saisie reprend au début.
  useEffect(() => {
    if (!errorKey) return;
    row.current?.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-10px)" },
        { transform: "translateX(9px)" },
        { transform: "translateX(-6px)" },
        { transform: "translateX(4px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 420, easing: "ease-out" },
    );
    input.current?.focus();
  }, [errorKey]);

  const slot = (index: number) => (
    <InputOTPSlot
      index={index}
      mask={!reveal}
      aria-invalid={state === "error" || undefined}
      className={cn(
        "size-12 text-xl font-semibold tabular-nums sm:size-14 sm:text-2xl",
        value[index] && state === "idle" && "bg-primary/5",
        state === "success" && "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      )}
    />
  );

  return (
    <div className="flex items-center justify-center gap-3">
      <div ref={row}>
        <InputOTP
          ref={input}
          maxLength={CODE_LENGTH}
          pattern={DIGITS_ONLY}
          inputMode="numeric"
          value={value}
          onChange={onChange}
          onComplete={onComplete}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-label={label}
          containerClassName="gap-2"
        >
          {/* Trois paires de chiffres : « 12 – 34 – 56 ». */}
          {Array.from({ length: CODE_LENGTH / 2 }, (_, pair) => (
            <Fragment key={pair}>
              {pair > 0 && <InputOTPSeparator />}
              <InputOTPGroup>
                {slot(pair * 2)}
                {slot(pair * 2 + 1)}
              </InputOTPGroup>
            </Fragment>
          ))}
        </InputOTP>
      </div>
      {onRevealChange && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-12 rounded-xl sm:size-14"
          onClick={() => onRevealChange(!reveal)}
          aria-label={reveal ? t("pin.hide") : t("pin.show")}
          aria-pressed={reveal}
        >
          {reveal ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </Button>
      )}
    </div>
  );
}

/** Anneau de 6 segments autour d'une icône : chaque chiffre saisi en allume un. */
export function CodeRing({
  filled,
  state,
  children,
}: {
  filled: number;
  state: "idle" | "error" | "success" | "blocked";
  children: React.ReactNode;
}) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const gap = 7;
  const seg = c / CODE_LENGTH - gap;
  return (
    <div className="relative grid size-28 place-items-center">
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <circle
            key={i}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${seg} ${c - seg}`}
            strokeDashoffset={-i * (seg + gap)}
            className={cn("transition-[stroke] duration-300", {
              "stroke-emerald-500": state === "success",
              "stroke-destructive": state !== "success" && (state === "error" || state === "blocked"),
              "stroke-primary": state !== "success" && !(state === "error" || state === "blocked") && i < filled,
              "stroke-muted": state !== "success" && !(state === "error" || state === "blocked") && i >= filled,
            })}
            style={{ transitionDelay: state === "success" ? `${i * 50}ms` : undefined }}
          />
        ))}
      </svg>
      <span
        className={cn("grid size-20 place-items-center rounded-full transition-colors duration-300", {
          "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400": state === "success",
          "bg-destructive/10 text-destructive": state !== "success" && (state === "error" || state === "blocked"),
          "bg-muted text-foreground": state !== "success" && !(state === "error" || state === "blocked"),
        })}
      >
        {children}
      </span>
    </div>
  );
}
