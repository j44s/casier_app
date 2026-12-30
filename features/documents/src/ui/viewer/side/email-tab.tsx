"use client";

import { Info, Link2, Paperclip, Send } from "lucide-react";
import { useId, useMemo, useState } from "react";
import type * as React from "react";
import { toast } from "sonner";

import { fullNameOf, useProfile } from "@casier/account/lib/profile-store";
import { DEMO_ACCOUNTS } from "@casier/core/demo-accounts";
import { formatList } from "@casier/core/i18n";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { RecipientsInput } from "@casier/ui/components/recipients-input";
import { Textarea } from "@casier/ui/components/textarea";
import { ToggleGroup, ToggleGroupItem } from "@casier/ui/components/toggle-group";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { useActivity, useSendEmail } from "../../../application/use-activity";
import type { EmailAttachment } from "../../../domain/activity";
import {
  EMAIL_MAX_RECIPIENTS,
  EMAIL_MESSAGE_MAX,
  EMAIL_SUBJECT_MAX,
  type EmailDraft,
  type EmailError,
  validateEmail,
} from "../../../domain/email";
import { formatBytes } from "../../../domain/format";
import type { Item } from "../../../domain/item";
import { useFormatters } from "./use-formatters";

const ATTACHMENTS: readonly EmailAttachment[] = ["file", "link"];
const MAX: Partial<Record<EmailError, number>> = {
  tooManyRecipients: EMAIL_MAX_RECIPIENTS,
  subjectTooLong: EMAIL_SUBJECT_MAX,
  messageTooLong: EMAIL_MESSAGE_MAX,
};
/** Derniers envois affichés sous le formulaire. */
const RECENT = 3;

/**
 * Onglet « Email » : envoi du document (fichier joint ou lien), objet et message préremplis. L'envoi est simulé par
 * le serveur et apparaît dans « Activités ». Lire le document suffit ; pas d'envoi depuis la corbeille.
 */
export function EmailTab({ item }: { item: Item }) {
  const { t } = useTranslation(["documents", "common"]);
  const locale = useLocale();
  const f = useFormatters();
  const { profile } = useProfile();
  const ids = { to: useId(), subject: useId(), message: useId() };
  const initial = (): EmailDraft => ({
    to: [],
    subject: item.name,
    message: t("email.defaultMessage", { name: item.name, sender: fullNameOf(profile) }),
    attachment: "file",
  });
  const [draft, setDraft] = useState<EmailDraft>(initial);
  const [submitted, setSubmitted] = useState(false);
  const send = useSendEmail(item.id);
  const { data: activity = [] } = useActivity(item.id);
  const recent = activity.filter((a) => a.kind === "emailed").slice(0, RECENT);
  const book = useMemo(
    () =>
      DEMO_ACCOUNTS.filter((a) => a.email !== profile.email).map((a) => ({
        name: `${a.firstName} ${a.lastName}`,
        email: a.email,
      })),
    [profile.email],
  );

  const errors = validateEmail(draft);
  const message = (key: keyof typeof errors) => {
    const e = submitted ? errors[key] : undefined;
    return e && t(`email.errors.${e}`, { max: MAX[e] ?? 0 });
  };
  const set = <K extends keyof EmailDraft>(key: K, value: EmailDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  if (item.trashedAt) return <p className="text-muted-foreground px-5 py-5 text-sm">{t("email.trashed")}</p>;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    send.mutate(draft, {
      onSuccess: () => {
        toast.success(t("email.sent"), { description: t("email.sentTo", { to: formatList(locale, draft.to) }) });
        setDraft(initial());
        setSubmitted(false);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex min-h-full flex-col">
      <fieldset disabled={send.isPending} className="grid content-start gap-5 px-5 py-5">
        <div className="grid gap-2">
          <Label htmlFor={ids.to}>
            {t("email.to")}
            <span aria-hidden className="text-destructive">
              *
            </span>
          </Label>
          <RecipientsInput
            id={ids.to}
            value={draft.to}
            onChange={(to) => set("to", to)}
            invalid={Boolean(message("to"))}
            suggestions={book}
          />
          {message("to") ? (
            <p className="text-destructive text-xs">{message("to")}</p>
          ) : (
            <p className="text-muted-foreground text-xs">{t("email.toHint")}</p>
          )}
        </div>

        <div className="grid gap-2">
          <Label htmlFor={ids.subject}>
            {t("email.subject")}
            <span aria-hidden className="text-destructive">
              *
            </span>
          </Label>
          <Input
            id={ids.subject}
            value={draft.subject}
            maxLength={EMAIL_SUBJECT_MAX}
            onChange={(e) => set("subject", e.target.value)}
            aria-invalid={Boolean(message("subject"))}
          />
          {message("subject") && <p className="text-destructive text-xs">{message("subject")}</p>}
        </div>

        <div className="grid gap-2">
          <Label htmlFor={ids.message}>{t("email.message")}</Label>
          <Textarea
            id={ids.message}
            value={draft.message}
            maxLength={EMAIL_MESSAGE_MAX}
            rows={7}
            onChange={(e) => set("message", e.target.value)}
            aria-invalid={Boolean(message("message"))}
            className="min-h-36"
          />
          {message("message") && <p className="text-destructive text-xs">{message("message")}</p>}
        </div>

        <div className="grid gap-2">
          <span className="text-sm font-medium">{t("email.attachment")}</span>
          <ToggleGroup
            aria-label={t("email.attachment")}
            variant="outline"
            size="sm"
            value={[draft.attachment]}
            onValueChange={(v) => v[0] && set("attachment", v[0] as EmailAttachment)}
          >
            {ATTACHMENTS.map((a) => (
              <ToggleGroupItem
                key={a}
                value={a}
                className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary px-3"
              >
                {a === "file" ? <Paperclip /> : <Link2 />} {t(`email.attachment_${a}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="text-muted-foreground text-xs">
            {draft.attachment === "file"
              ? t("email.attachmentHint_file", { size: formatBytes(item.size, locale) })
              : t("email.attachmentHint_link")}
          </p>
        </div>

        {recent.length > 0 && (
          <section className="grid gap-2 border-t pt-4">
            <h3 className="text-sm font-semibold">{t("email.recent")}</h3>
            <ul className="grid gap-2">
              {recent.map(
                (a) =>
                  a.kind === "emailed" && (
                    <li key={a.id} className="bg-muted/40 grid gap-0.5 rounded-lg px-3 py-2 text-xs">
                      <span className="truncate font-medium">{a.subject}</span>
                      <span className="text-muted-foreground truncate">
                        {t("email.sentTo", { to: a.to.join(", ") })} · {f.stamp(a.at)}
                      </span>
                    </li>
                  ),
              )}
            </ul>
          </section>
        )}
      </fieldset>

      <div className="bg-background sticky bottom-0 mt-auto flex items-center gap-3 border-t px-5 py-3">
        <p className="text-muted-foreground flex flex-1 items-start gap-1.5 text-xs">
          <Info className="mt-px size-3.5 shrink-0" />
          {t("email.notice")}
        </p>
        <Button type="submit" disabled={send.isPending}>
          <Send /> {send.isPending ? t("email.sending") : t("email.send")}
        </Button>
      </div>
    </form>
  );
}
