"use client";

import { LoaderCircle, Send, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { isValidEmail } from "@casier/core/validation";
import { Button } from "@casier/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@casier/ui/components/dialog";
import { Input } from "@casier/ui/components/input";
import { Textarea } from "@casier/ui/components/textarea";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useEmailSettings } from "../application/use-email-settings";
import { contacts, useEmails } from "../application/use-emails";
import type { Person } from "../domain/email";

/** Message à rédiger : nouveau, réponse ou transfert (champs pré-remplis). */
export type ComposeRequest = { mode: "new" | "reply" | "forward"; to: Person[]; subject: string; quote?: string };

const personOf = (email: string): Person =>
  contacts().find((c) => c.email.toLowerCase() === email.toLowerCase()) ?? { name: "", email };

/** Fenêtre de rédaction : destinataires (adresses validées), objet, message avec la signature. */
export function ComposerDialog({ request, onClose }: { request: ComposeRequest | null; onClose: () => void }) {
  const { t } = useTranslation(["email", "common"]);
  const { send } = useEmails();
  const { settings } = useEmailSettings();
  const [to, setTo] = useState<Person[]>([]);
  const [pending, setPending] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  // Pré-remplissage à chaque ouverture.
  useEffect(() => {
    if (!request) return;
    setTo(request.to);
    setPending("");
    setSubject(request.subject);
    const signature = settings.signature.trim() ? `\n\n-- \n${settings.signature.trim()}` : "";
    setBody(`${signature}${request.quote ? `\n\n${request.quote}` : ""}`);
    setSending(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  /** Adresses de `value` ajoutées aux destinataires ; renvoie la liste obtenue et ce qui n'est pas valide. */
  const parse = (value: string) => {
    const parts = value
      .split(/[,;\s]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    const recipients = [...to];
    for (const p of parts.filter(isValidEmail))
      if (!recipients.some((r) => r.email === p)) recipients.push(personOf(p));
    return { recipients, invalid: parts.filter((p) => !isValidEmail(p)) };
  };
  const commit = (value = pending) => {
    const { recipients, invalid } = parse(value);
    setTo(recipients);
    setPending(invalid.join(" "));
  };

  const submit = async () => {
    const { recipients, invalid } = parse(pending);
    if (invalid.length) {
      toast.error(t("common:validation.email"), { description: invalid.join(", ") });
      return;
    }
    if (!recipients.length) {
      toast.error(t("composer.noRecipient"));
      return;
    }
    setTo(recipients);
    setPending("");
    setSending(true);
    await send({ to: recipients, subject: subject.trim() || t("composer.noSubject"), body });
    toast.success(t("composer.sent"), { description: t("composer.sentDescription") });
    onClose();
  };

  const suggestions = pending.trim()
    ? contacts()
        .filter(
          (c) =>
            !to.some((p) => p.email === c.email) &&
            `${c.name} ${c.email}`.toLowerCase().includes(pending.trim().toLowerCase()),
        )
        .slice(0, 4)
    : [];

  return (
    <Dialog open={Boolean(request)} onOpenChange={(open) => !open && !sending && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{request ? t(`composer.titles.${request.mode}`) : ""}</DialogTitle>
          <DialogDescription>{t("composer.description")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="relative">
            <div
              className={cn(
                "border-input focus-within:border-ring focus-within:ring-ring/50 flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border px-2 py-1 text-sm focus-within:ring-3",
              )}
            >
              <span className="text-muted-foreground pr-1">{t("composer.to")}</span>
              {to.map((p) => (
                <span
                  key={p.email}
                  className="bg-muted inline-flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-xs"
                >
                  {p.name || p.email}
                  <button
                    type="button"
                    aria-label={t("composer.remove", { name: p.name || p.email })}
                    onClick={() => setTo((list) => list.filter((x) => x.email !== p.email))}
                    className="hover:bg-foreground/10 rounded-full p-0.5"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <input
                value={pending}
                onChange={(e) => {
                  const v = e.target.value;
                  if (/[,;]$/.test(v)) commit(v);
                  else setPending(v);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && pending.trim()) {
                    e.preventDefault();
                    if (suggestions[0] && !isValidEmail(pending.trim())) {
                      setTo((list) => [...list, suggestions[0]!]);
                      setPending("");
                    } else commit();
                  } else if (e.key === "Backspace" && !pending && to.length) setTo((list) => list.slice(0, -1));
                }}
                onBlur={() => pending.trim() && isValidEmail(pending.trim()) && commit()}
                placeholder={to.length ? "" : t("composer.placeholder")}
                aria-label={t("composer.recipients")}
                className="min-w-40 flex-1 bg-transparent py-1 outline-none"
              />
            </div>
            {suggestions.length > 0 && (
              <ul className="bg-popover absolute inset-x-0 top-full z-10 mt-1 grid rounded-md border p-1 shadow-md">
                {suggestions.map((c) => (
                  <li key={c.email}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setTo((list) => [...list, c]);
                        setPending("");
                      }}
                      className="hover:bg-muted flex w-full flex-col items-start rounded px-2 py-1.5 text-left"
                    >
                      <span className="text-sm">{c.name}</span>
                      <span className="text-muted-foreground text-xs">{c.email}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={t("composer.subject")}
            aria-label={t("composer.subject")}
          />
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t("composer.bodyPlaceholder")}
            aria-label={t("composer.body")}
            className="min-h-60 resize-y"
            autoFocus={request?.mode !== "new"}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={sending}>
            {t("common:actions.cancel")}
          </Button>
          <Button onClick={submit} disabled={sending}>
            {sending ? <LoaderCircle className="animate-spin" /> : <Send />}
            {t("composer.send")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
