"use client";

import { ArrowLeft, MailCheck } from "lucide-react";
import type * as React from "react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { isValidIdentifier } from "../domain/login";
import { IdentifierField } from "./identifier-field";

/** Mot de passe oublié : saisie de l'identifiant, puis confirmation de l'envoi du lien (simulation). */
export function ForgotPassword({
  initialIdentifier,
  direction,
  onBack,
  onDone,
}: {
  /** Identifiant déjà saisi à la connexion. */
  initialIdentifier: string;
  /** Sens de l'animation d'entrée. */
  direction: 1 | -1;
  onBack: () => void;
  /** « Retour à la connexion » après l'envoi : la connexion repart d'un formulaire vierge. */
  onDone: () => void;
}) {
  const { t } = useTranslation("login");
  const [resetIdentifier, setResetIdentifier] = useState(initialIdentifier);
  const [resetTouched, setResetTouched] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const fieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fieldRef.current?.focus();
  }, [resetSent]);

  const resetValid = isValidIdentifier(resetIdentifier.trim());
  const showResetError = resetTouched && !resetValid;

  const onResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetValid) {
      setResetTouched(true);
      fieldRef.current?.focus();
      return;
    }
    setResetSent(true);
  };

  return (
    <div
      key={resetSent ? "forgot-sent" : "forgot"}
      className={cn("animate-in fade-in-0 duration-300 ease-out", {
        "slide-in-from-right-8": direction > 0,
        "slide-in-from-left-8": direction <= 0,
      })}
    >
      {resetSent ? (
        <div className="text-center">
          <span className="bg-primary/10 text-primary animate-in zoom-in-50 mx-auto mb-4 grid size-12 place-items-center rounded-full duration-500">
            <MailCheck className="size-6" />
          </span>
          <h2 className="text-2xl font-bold tracking-tight">{t("forgot.sentTitle")}</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("forgot.sentBefore")} <span className="text-foreground font-medium">{resetIdentifier.trim()}</span>
            {t("forgot.sentAfter")}
          </p>
          <Button type="button" className="mt-8 h-10 w-full" onClick={onDone}>
            <ArrowLeft />
            {t("forgot.backToLogin")}
          </Button>
        </div>
      ) : (
        <>
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight">{t("forgot.title")}</h2>
            <p className="text-muted-foreground mt-1 text-sm">{t("forgot.description")}</p>
          </div>

          <form onSubmit={onResetSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <IdentifierField
                id="reset-identifier"
                inputRef={fieldRef}
                value={resetIdentifier}
                onChange={setResetIdentifier}
                showError={showResetError}
                onBlur={() => resetIdentifier.trim() !== "" && setResetTouched(true)}
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-10"
                onClick={onBack}
                aria-label={t("forgot.backToLogin")}
              >
                <ArrowLeft />
              </Button>
              <Button type="submit" className="h-10 flex-1" disabled={resetIdentifier.trim() === ""}>
                {t("forgot.send")}
              </Button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
