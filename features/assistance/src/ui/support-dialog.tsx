"use client";

import { Send } from "lucide-react";
import { useId, useState } from "react";
import type * as React from "react";
import { toast } from "sonner";

import { useProfile } from "@casier/account/lib/profile-store";
import { Button } from "@casier/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@casier/ui/components/dialog";
import { Label } from "@casier/ui/components/label";
import { RecipientsInput } from "@casier/ui/components/recipients-input";
import { Textarea } from "@casier/ui/components/textarea";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { contacts } from "../application/use-assistance-settings";
import { DEFAULT_SUPPORT_RECIPIENT, MIN_DESCRIPTION, type Problem, PROBLEMS } from "../domain/support";

/** Fenêtre « Aide et support » : destinataires, type de problème et description. */
export function SupportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation(["assistance", "common"]);
  const { profile } = useProfile();
  const ids = { recipients: useId(), description: useId() };
  const [recipients, setRecipients] = useState<string[]>([DEFAULT_SUPPORT_RECIPIENT]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const errors = {
    recipients: recipients.length === 0 ? t("support.recipientsMissing") : null,
    problem: problem === null ? t("support.problemMissing") : null,
    description:
      description.trim().length < MIN_DESCRIPTION ? t("support.descriptionTooShort", { min: MIN_DESCRIPTION }) : null,
  };
  const show = (key: keyof typeof errors) => (submitted ? errors[key] : null);

  const reset = () => {
    setRecipients([DEFAULT_SUPPORT_RECIPIENT]);
    setProblem(null);
    setDescription("");
    setSubmitted(false);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (errors.recipients || errors.problem || errors.description) return;
    toast.success(t("support.sent"), {
      description: t("support.sentTo", { count: recipients.length }),
    });
    onOpenChange(false);
    reset();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={onSubmit} noValidate className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{t("support.title")}</DialogTitle>
            <DialogDescription>{t("support.description", { email: profile.email })}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-1.5">
            <Label htmlFor={ids.recipients}>{t("support.recipients")}</Label>
            <RecipientsInput
              id={ids.recipients}
              value={recipients}
              onChange={setRecipients}
              invalid={Boolean(show("recipients"))}
              suggestions={contacts()}
            />
            {show("recipients") ? (
              <p className="text-destructive text-xs">{show("recipients")}</p>
            ) : (
              <p className="text-muted-foreground text-xs">{t("support.recipientsHint")}</p>
            )}
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">{t("support.problem")}</legend>
            <div role="radiogroup" className="flex flex-wrap gap-2">
              {PROBLEMS.map((p) => {
                const active = p === problem;
                return (
                  <button
                    key={p}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setProblem(p)}
                    className={cn(
                      "focus-visible:ring-ring/50 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3",
                      {
                        "border-primary bg-primary text-primary-foreground": active,
                        "hover:bg-muted text-muted-foreground hover:text-foreground": !active,
                      },
                    )}
                  >
                    {t(`problems.${p}.label`)}
                  </button>
                );
              })}
            </div>
            {show("problem") && <p className="text-destructive text-xs">{show("problem")}</p>}
          </fieldset>

          <div className="grid gap-1.5">
            <div className="flex items-baseline justify-between">
              <Label htmlFor={ids.description}>{t("support.description_label")}</Label>
              <span
                className={cn("text-xs tabular-nums", {
                  "text-muted-foreground": description.trim().length >= MIN_DESCRIPTION,
                  "text-muted-foreground/70": description.trim().length < MIN_DESCRIPTION,
                })}
              >
                {t("support.counter", { length: description.trim().length, min: MIN_DESCRIPTION })}
              </span>
            </div>
            <Textarea
              id={ids.description}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={problem ? t(`problems.${problem}.hint`) : t("support.descriptionPlaceholder")}
              className="max-h-60 min-h-28"
              aria-invalid={Boolean(show("description")) || undefined}
            />
            {show("description") && <p className="text-destructive text-xs">{show("description")}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("common:actions.cancel")}
            </Button>
            <Button type="submit">
              <Send /> {t("send.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
