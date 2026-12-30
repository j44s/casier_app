"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { useSessionEnvironment } from "@casier/account/lib/session-environment";
import { Button } from "@casier/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@casier/ui/components/dialog";
import { Textarea } from "@casier/ui/components/textarea";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { sendToAssistance, useAssistanceSettings } from "../application/use-assistance-settings";
import { MIN_MESSAGE } from "../domain/assistance";

/**
 * Demande à l'assistance : un seul champ de texte. Le message part vers l'assistance
 * paramétrée pour l'environnement de la session (page « Assistance » des paramètres).
 */
export function AssistanceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">{open && <AssistanceForm onOpenChange={onOpenChange} />}</DialogContent>
    </Dialog>
  );
}

function AssistanceForm({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation(["assistance", "common"]);
  const { settings } = useAssistanceSettings();
  const current = useSessionEnvironment();
  const environment = t(`common:environments.${current}`);
  const target = settings[current];
  const configured = target.recipients.length > 0;

  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const tooShort = message.trim().length < MIN_MESSAGE;

  const submit = async () => {
    setSubmitted(true);
    if (tooShort || !configured) return;
    setSending(true);
    await sendToAssistance();
    setSending(false);
    toast.success(t("dialog.sent"), {
      description: `${target.recipients.join(", ")} · ${environment}`,
    });
    onOpenChange(false);
  };

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>{t("dialog.title")}</DialogTitle>
        <DialogDescription className="flex flex-wrap items-center gap-x-1.5">
          {configured ? (
            <span>{t("dialog.sentTo", { environment, recipients: target.recipients.join(", ") })}</span>
          ) : (
            <span>{t("dialog.notConfigured", { environment })}</span>
          )}
        </DialogDescription>
      </DialogHeader>

      <Textarea
        aria-label={t("dialog.message")}
        placeholder={t("dialog.messagePlaceholder")}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        aria-invalid={submitted && tooShort}
        autoFocus
        className="min-h-40"
      />
      {submitted && tooShort && (
        <p className="text-destructive -mt-2 text-sm">{t("dialog.tooShort", { min: MIN_MESSAGE })}</p>
      )}
      {/* Texte paramétrable, par environnement, dans la page « Assistance » des paramètres. */}
      {target.helpText.trim() && (
        <p className="text-muted-foreground -mt-2 text-sm whitespace-pre-line">{target.helpText}</p>
      )}

      <DialogFooter className="items-center sm:justify-between">
        <Link
          href="/assistance"
          onClick={() => onOpenChange(false)}
          className="text-muted-foreground hover:text-foreground text-sm underline-offset-4 hover:underline"
        >
          {t("dialog.configure")}
        </Link>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("common:actions.cancel")}
          </Button>
          <Button type="submit" disabled={sending || !configured}>
            {sending ? t("send.sending") : t("send.send")}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
