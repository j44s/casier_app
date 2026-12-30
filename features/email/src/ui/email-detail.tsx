"use client";

import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Ban,
  FileSpreadsheet,
  FileText,
  Forward,
  Inbox,
  MailOpen,
  Paperclip,
  Reply,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { useServices } from "@casier/account/lib/access-store";
import { formatFull, formatRelative } from "@casier/core/dates";
import { formatNumber } from "@casier/core/i18n";
import { Button } from "@casier/ui/components/button";
import { Initials } from "@casier/ui/components/initials";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useEmailSettings } from "../application/use-email-settings";
import { useEmails } from "../application/use-emails";
import { type Email, type Person, sizeOf } from "../domain/email";
import type { ComposeRequest } from "./composer-dialog";
import { IconAction } from "@casier/ui/custom/icon-action";
import { LabelMenu } from "./email-actions";
import { LabelChip } from "./label-chip";

const nameOf = (p: Person) => p.name || p.email;

/** Texte cité dans une réponse : chaque ligne précédée de « > ». */
const quoted = (body: string) =>
  body
    .split("\n")
    .map((l) => `> ${l}`)
    .join("\n");

/** Détail d'un message : actions, en-tête (expéditeur, destinataires, date), texte et pièces jointes. */
export function EmailDetail({
  email,
  onBack,
  onClose,
  onCompose,
  onManageLabels,
  className,
}: {
  email: Email;
  onBack: () => void;
  /** Le message quitte la vue (archivé, supprimé…). */
  onClose: () => void;
  onCompose: (request: ComposeRequest) => void;
  onManageLabels: () => void;
  className?: string;
}) {
  const { t } = useTranslation(["email", "common"]);
  const locale = useLocale();
  const { can } = useServices();
  const canWrite = can("email", "create");
  const canSort = can("email", "update");
  const canDelete = can("email", "delete");
  const { settings } = useEmailSettings();
  const { me, markRead, setStarred, move, deleteForever } = useEmails();
  const labels = settings.labels.filter((l) => email.labels.includes(l.id));
  /** Taille d'une pièce jointe : « 1,2 Mo » / « 1.2 MB ». */
  const size = (bytes: number) => {
    const { value, unit } = sizeOf(bytes);
    return t(`size.${unit}`, { value: formatNumber(locale, value) });
  };
  const sent = email.folder === "sent";

  const moveTo = (folder: Email["folder"], message: string) => {
    move([email.id], folder);
    onClose();
    toast.success(message, {
      action: { label: t("common:actions.cancel"), onClick: () => move([email.id], email.folder) },
    });
  };

  const reply = () =>
    onCompose({
      mode: "reply",
      to: sent ? email.to : [email.from],
      subject: /^re\s*:/i.test(email.subject) ? email.subject : `${t("detail.replyPrefix")}${email.subject}`,
      quote: `${t("detail.quote", { date: formatFull(email.at, locale), name: nameOf(email.from), email: email.from.email })}\n${quoted(email.body)}`,
    });
  const forward = () =>
    onCompose({
      mode: "forward",
      to: [],
      subject: /^(tr|fwd)\s*:/i.test(email.subject) ? email.subject : `${t("detail.forwardPrefix")}${email.subject}`,
      quote: `${t("detail.forwardHeader", { name: nameOf(email.from), email: email.from.email, subject: email.subject })}\n\n${email.body}`,
    });

  return (
    <article className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)} aria-label={email.subject}>
      {/* ---------- actions ---------- */}
      <div className="flex h-12 shrink-0 items-center gap-1 border-b px-2">
        <IconAction label={t("detail.back")} onClick={onBack}>
          <ArrowLeft />
        </IconAction>
        <span className="bg-border mx-1 h-5 w-px" />
        {canSort && email.folder === "inbox" && (
          <IconAction label={t("actions.archive")} onClick={() => moveTo("archive", t("detail.toasts.archived"))}>
            <Archive />
          </IconAction>
        )}
        {canSort && (email.folder === "archive" || email.folder === "spam" || email.folder === "trash") && (
          <IconAction label={t("actions.restore")} onClick={() => moveTo("inbox", t("detail.toasts.moved"))}>
            {email.folder === "archive" ? <ArchiveRestore /> : <Inbox />}
          </IconAction>
        )}
        {canSort && email.folder !== "spam" && !sent && email.folder !== "trash" && (
          <IconAction label={t("actions.reportSpam")} onClick={() => moveTo("spam", t("detail.toasts.reported"))}>
            <Ban />
          </IconAction>
        )}
        {canDelete &&
          (email.folder === "trash" ? (
            <IconAction
              label={t("actions.deleteForever")}
              onClick={() => {
                deleteForever([email.id]);
                onClose();
                toast.success(t("detail.toasts.deletedForever"));
              }}
            >
              <Trash2 />
            </IconAction>
          ) : (
            <IconAction label={t("common:actions.delete")} onClick={() => moveTo("trash", t("detail.toasts.trashed"))}>
              <Trash2 />
            </IconAction>
          ))}
        {canSort && (
          <>
            <span className="bg-border mx-1 h-5 w-px" />
            <IconAction
              label={t("actions.markUnread")}
              onClick={() => {
                markRead([email.id], false);
                onClose();
              }}
            >
              <MailOpen />
            </IconAction>
            <LabelMenu emails={[email]} onManage={onManageLabels} />
          </>
        )}
        <span className="text-muted-foreground ml-auto hidden truncate px-2 text-xs sm:block">
          {t(`folders.${email.folder}`)}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-3xl gap-5 px-5 py-6">
          {/* ---------- objet ---------- */}
          <div className="flex items-start gap-3">
            <h2 className="min-w-0 flex-1 text-xl font-semibold text-balance">{email.subject}</h2>
            {canSort && (
              <IconAction
                label={email.starred ? t("actions.unfollow") : t("actions.follow")}
                onClick={() => setStarred([email.id], !email.starred)}
              >
                <Star className={cn(email.starred && "fill-amber-400 text-amber-500")} />
              </IconAction>
            )}
          </div>
          {labels.length > 0 && (
            <div className="-mt-2 flex flex-wrap gap-1.5">
              {labels.map((l) => (
                <LabelChip key={l.id} label={l} />
              ))}
            </div>
          )}

          {/* ---------- expéditeur ---------- */}
          <div className="flex items-start gap-3">
            <Initials name={nameOf(email.from)} className="size-10 text-sm ring-0" />
            <div className="grid min-w-0 flex-1 gap-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="truncate text-sm">
                  <span className="font-semibold">{sent ? t("detail.you") : nameOf(email.from)}</span>{" "}
                  <span className="text-muted-foreground">&lt;{email.from.email}&gt;</span>
                </p>
                <time
                  dateTime={email.at}
                  title={formatFull(email.at, locale)}
                  className="text-muted-foreground text-xs"
                >
                  {formatRelative(email.at, new Date(), locale)}
                </time>
              </div>
              <p className="text-muted-foreground truncate text-xs">
                {t("detail.toLine", {
                  names:
                    email.to.map((p) => (p.email === me.email ? t("detail.me") : nameOf(p))).join(", ") ||
                    t("detail.noRecipient"),
                })}
              </p>
            </div>
          </div>

          {/* ---------- texte ---------- */}
          <div dir="auto" className="text-sm leading-relaxed whitespace-pre-line">
            {email.body}
          </div>

          {/* ---------- pièces jointes ---------- */}
          {email.attachments.length > 0 && (
            <section className="grid gap-2">
              <h3 className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
                <Paperclip className="size-3.5" />
                {t("detail.attachments", { count: email.attachments.length })}
              </h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {email.attachments.map((a) => {
                  const Icon = a.type.includes("excel") || a.name.endsWith(".xlsx") ? FileSpreadsheet : FileText;
                  return (
                    <li key={a.name}>
                      <button
                        type="button"
                        onClick={() =>
                          toast.info(t("detail.demoAttachment"), {
                            description: t("detail.demoAttachmentDescription", { name: a.name }),
                          })
                        }
                        className="hover:bg-muted flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors"
                      >
                        <span className="bg-primary/10 text-primary grid size-9 shrink-0 place-items-center rounded-md">
                          <Icon className="size-4" />
                        </span>
                        <span className="grid min-w-0">
                          <span className="truncate text-sm font-medium">{a.name}</span>
                          <span className="text-muted-foreground text-xs">{size(a.size)}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* ---------- répondre ---------- */}
          {canWrite && email.folder !== "trash" && (
            <div className="flex flex-wrap gap-2 border-t pt-5">
              <Button variant="outline" onClick={reply}>
                <Reply /> {t("detail.reply")}
              </Button>
              <Button variant="outline" onClick={forward}>
                <Forward /> {t("detail.forward")}
              </Button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
