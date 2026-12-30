"use client";

import { Check, CheckCheck } from "lucide-react";
import type * as React from "react";
import { Fragment } from "react";

import { formatBytes } from "@casier/documents/domain/format";
import type { Item } from "@casier/documents/domain/item";
import { ExtensionIcon } from "@casier/documents/ui/file-icon";
import { intlLocale, type Locale } from "@casier/core/i18n";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useReadingDirection } from "../application/use-messagerie-preferences";
import type { Attachment, Message } from "../domain/conversation";
import type { MessageriePreferences } from "../domain/preferences";

const time = (iso: string, locale: Locale) =>
  new Date(iso).toLocaleTimeString(intlLocale(locale), { hour: "2-digit", minute: "2-digit" });

function dayLabel(iso: string, locale: Locale, labels: { today: string; yesterday: string }) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return labels.today;
  if (d.toDateString() === yesterday.toDateString()) return labels.yesterday;
  return d.toLocaleDateString(intlLocale(locale), { weekday: "long", day: "numeric", month: "long" });
}

/** Pièce jointe : ouvre la visionneuse si le fichier est encore dans « Fichiers ». */
function AttachmentChip({ attachment, mine, onOpen }: { attachment: Attachment; mine: boolean; onOpen?: () => void }) {
  const { t } = useTranslation("messagerie");
  const locale = useLocale();
  const body = (
    <>
      <ExtensionIcon name={attachment.name} className="h-8 w-6" />
      <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] text-start">
        <span className="truncate text-xs font-medium">{attachment.name}</span>
        <span className={cn("text-[11px]", { "text-primary-foreground/75": mine, "text-muted-foreground": !mine })}>
          {onOpen ? formatBytes(attachment.size, locale) : t("messages.unavailable")}
        </span>
      </span>
    </>
  );
  const cls = cn(
    "flex w-60 max-w-full items-center gap-2.5 rounded-lg p-2 transition-colors",
    mine ? "bg-primary-foreground/15" : "bg-background",
  );
  return onOpen ? (
    <button
      type="button"
      onClick={onOpen}
      className={cn(cls, { "hover:bg-primary-foreground/25": mine, "hover:bg-background/70": !mine })}
    >
      {body}
    </button>
  ) : (
    <div className={cn(cls, "opacity-70")}>{body}</div>
  );
}

function Receipt({ read }: { read?: boolean }) {
  const { t } = useTranslation("messagerie");
  return read ? (
    <>
      <CheckCheck className="text-primary size-3.5" /> {t("messages.read")}
    </>
  ) : (
    <>
      <Check className="size-3.5" /> {t("messages.sent")}
    </>
  );
}

function TypingDots() {
  return (
    <span className="bg-muted animate-in fade-in-0 flex gap-1 rounded-2xl rounded-ss-md px-4 py-3.5">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="bg-muted-foreground/60 size-1.5 animate-bounce rounded-full"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * Messages d'une conversation, groupés par jour. L'avatar est aligné sur le haut du premier message d'une série.
 * Disposition (préférences) :
 * - « split » : vos messages en fin de ligne, ceux du cabinet en début ;
 * - « start » : tous en début de ligne, avec le nom de l'auteur en tête de série.
 * Début et fin de ligne suivent le sens de lecture : en lecture de droite à gauche, tout est inversé.
 */
export function MessageList({
  messages,
  isMine,
  authorOf,
  typingAvatar,
  preferences,
  typing = false,
  resolve = () => undefined,
  onPreview,
}: {
  messages: Message[];
  /** Messages de la personne qui lit (selon le point de vue : l'entreprise ou le cabinet). */
  isMine: (m: Message) => boolean;
  /** Nom et avatar de l'auteur d'un message. */
  authorOf: (m: Message) => { name: string; avatar: React.ReactNode };
  /** Avatar affiché à côté de « en train d'écrire… ». */
  typingAvatar?: React.ReactNode;
  preferences: MessageriePreferences;
  typing?: boolean;
  resolve?: (a: Attachment) => Item | undefined;
  onPreview?: (item: Item, all: Item[]) => void;
}) {
  const { t } = useTranslation(["messagerie", "common"]);
  const locale = useLocale();
  const labels = { today: t("common:dates.groups.today"), yesterday: t("common:dates.groups.yesterday") };
  const day = (iso: string) => dayLabel(iso, locale, labels);
  const split = preferences.layout === "split";
  const { direction } = useReadingDirection();
  const lastMineId = messages.findLast(isMine)?.id;

  return (
    <div dir={direction} className="grid gap-3">
      {messages.map((m, i) => {
        const newDay = i === 0 || day(messages[i - 1]!.at) !== day(m.at);
        const mine = isMine(m);
        const author = authorOf(m);
        // En fin de ligne : vos messages, en disposition « split » seulement.
        const atEnd = mine && split;
        const firstOfRun = i === 0 || messages[i - 1]!.author !== m.author || newDay;
        const files = m.attachments.map((a) => ({ a, item: resolve(a) }));
        const available = files.flatMap(({ item }) => (item ? [item] : []));
        return (
          <Fragment key={m.id}>
            {newDay && (
              <div className="text-muted-foreground my-2 flex items-center gap-3 text-xs">
                <span className="bg-border h-px flex-1" />
                <span className="first-letter:uppercase">{day(m.at)}</span>
                <span className="bg-border h-px flex-1" />
              </div>
            )}
            <div className={cn("flex items-start gap-2", atEnd && "flex-row-reverse", !firstOfRun && "-mt-1.5")}>
              {/* avatar au niveau du premier message d'une série */}
              <span className="w-8 shrink-0">{firstOfRun && author.avatar}</span>
              <div className={cn("flex min-w-0 flex-1 flex-col gap-1", { "items-end": atEnd, "items-start": !atEnd })}>
                {firstOfRun && !split && <span className="px-1 text-xs font-semibold">{author.name}</span>}
                <div
                  className={cn(
                    "animate-in fade-in-0 slide-in-from-bottom-1 grid max-w-[min(32rem,85%)] gap-2 rounded-2xl px-3.5 py-2.5 text-sm duration-200",
                    {
                      "bg-primary text-primary-foreground": mine,
                      "bg-muted": !mine,
                      // Pointe de la bulle du côté de l'avatar, en haut de la série.
                      "rounded-se-md": firstOfRun && atEnd,
                      "rounded-ss-md": firstOfRun && !atEnd,
                    },
                  )}
                >
                  {m.text && (
                    <p dir="auto" className="break-words whitespace-pre-wrap">
                      {m.text}
                    </p>
                  )}
                  {files.map(({ a, item }, j) => (
                    <AttachmentChip
                      key={`${a.name}-${j}`}
                      attachment={a}
                      mine={mine}
                      onOpen={item && onPreview ? () => onPreview(item, available) : undefined}
                    />
                  ))}
                </div>
                <span className="text-muted-foreground flex items-center gap-1 px-1 text-[11px] tabular-nums">
                  {time(m.at, locale)}
                  {/* accusé de lecture : messages de l'entreprise, sous le dernier envoyé par la personne qui lit */}
                  {m.id === lastMineId && m.read !== undefined && (
                    <>
                      {" · "}
                      <Receipt read={m.read} />
                    </>
                  )}
                </span>
              </div>
            </div>
          </Fragment>
        );
      })}
      {typing && (
        <div className="flex items-start gap-2" role="status" aria-label={t("messages.typing")}>
          <span className="w-8 shrink-0">{typingAvatar}</span>
          <TypingDots />
        </div>
      )}
    </div>
  );
}
