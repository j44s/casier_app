"use client";

import { MessageSquareText, Paperclip, Search } from "lucide-react";
import type * as React from "react";
import { useMemo, useState } from "react";

import { companyById } from "@casier/core/companies";
import { formatRelative } from "@casier/core/dates";
import { Initials } from "@casier/ui/components/initials";
import { Input } from "@casier/ui/components/input";
import { Tabs, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { clientOf, contactById } from "../application/use-messagerie";
import { type Conversation, lastMessage, type Perspective, unreadOf } from "../domain/conversation";
import { ContactAvatar } from "./contact-avatar";
import { Thread } from "./thread";

export type Filter = "all" | "unread";

function ConversationRow({
  conversation,
  perspective,
  active,
  typing,
  onSelect,
}: {
  conversation: Conversation;
  perspective: Perspective;
  active: boolean;
  typing: boolean;
  onSelect: () => void;
}) {
  const { t } = useTranslation("messagerie");
  const locale = useLocale();
  const cabinet = perspective === "cabinet";
  const contact = contactById(conversation.contactId);
  const company = companyById(conversation.companyId);
  const last = lastMessage(conversation);
  const unread = unreadOf(conversation, perspective);
  // Préfixe de l'aperçu : « Vous » pour vos messages, le nom du client vu du cabinet.
  const mine = last && (last.author === "me") !== cabinet;
  const text = last ? last.text || (last.attachments.length ? t("inbox.attachment") : "") : "";
  const preview = !last
    ? ""
    : mine
      ? t("inbox.you", { text })
      : cabinet
        ? t("inbox.from", { name: clientOf(conversation.companyId), text })
        : text;
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "true" : undefined}
        className={cn("flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left transition-colors", {
          "bg-primary/10": active,
          "hover:bg-muted": !active,
        })}
      >
        {cabinet ? (
          <Initials name={company?.name ?? "?"} className="size-10 text-sm ring-0" />
        ) : (
          contact && <ContactAvatar contact={contact} />
        )}
        <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-0.5">
          <span className="flex min-w-0 items-baseline justify-between gap-2">
            <span className={cn("truncate text-sm", { "font-semibold": unread, "font-medium": !unread })}>
              {cabinet ? (company?.name ?? t("inbox.company")) : (contact?.name ?? t("inbox.cabinet"))}
            </span>
            {last && (
              <span
                className={cn("shrink-0 text-[11px] tabular-nums", {
                  "text-primary font-semibold": unread,
                  "text-muted-foreground": !unread,
                })}
              >
                {formatRelative(last.at, new Date(), locale)}
              </span>
            )}
          </span>
          <span className="truncate text-xs font-medium">
            {conversation.subject}
            {cabinet && contact && <span className="text-muted-foreground font-normal"> · {contact.name}</span>}
          </span>
          <span className="flex min-w-0 items-center justify-between gap-2">
            <span
              className={cn("flex min-w-0 flex-1 items-center gap-1 overflow-hidden text-xs", {
                "text-foreground": unread,
                "text-muted-foreground": !unread,
              })}
            >
              {typing ? (
                <span className="text-primary truncate italic">{t("inbox.typing")}</span>
              ) : (
                <>
                  {last?.attachments.length ? <Paperclip className="size-3 shrink-0" /> : null}
                  <span className="min-w-0 truncate">{preview}</span>
                </>
              )}
            </span>
            {unread > 0 && (
              <span className="bg-primary text-primary-foreground grid h-5 min-w-5 shrink-0 place-items-center rounded-full px-1 text-[11px] font-semibold tabular-nums">
                {unread}
              </span>
            )}
          </span>
        </span>
      </button>
    </li>
  );
}

/**
 * Boîte de réception : liste des conversations (toutes / non lues, recherche, filtres en plus) et fil ouvert.
 * Sur mobile, la liste et le fil s'affichent l'un après l'autre.
 */
export function Inbox({
  perspective = "client",
  conversations,
  unreadCount,
  typing,
  selectedId,
  onSelect,
  filter,
  onFilterChange,
  filters,
  action,
  emptyHint,
  className,
}: {
  perspective?: Perspective;
  conversations: Conversation[];
  unreadCount: number;
  typing: ReadonlySet<string>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  filter: Filter;
  onFilterChange: (filter: Filter) => void;
  /** Filtres propres à la vue, sous la recherche (ex. : entreprise). */
  filters?: React.ReactNode;
  /** Action à droite des onglets « Toutes / Non lues » (ex. : nouvelle conversation). */
  action?: React.ReactNode;
  /** Texte sous l'invite quand aucune conversation n'est ouverte. */
  emptyHint?: string;
  className?: string;
}) {
  const { t } = useTranslation("messagerie");
  const [query, setQuery] = useState("");
  const selected = conversations.find((c) => c.id === selectedId);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations.filter((c) => {
      // La conversation ouverte reste dans « Non lues » même une fois lue, pour ne pas disparaître sous le curseur.
      if (filter === "unread" && unreadOf(c, perspective) === 0 && c.id !== selectedId) return false;
      if (!q) return true;
      const fields = [
        c.subject,
        contactById(c.contactId)?.name ?? "",
        companyById(c.companyId)?.name ?? "",
        clientOf(c.companyId),
        ...c.messages.map((m) => m.text),
      ];
      return fields.some((s) => s.toLowerCase().includes(q));
    });
  }, [conversations, filter, query, selectedId, perspective]);

  return (
    <div className={cn("bg-card flex min-h-0 flex-1 overflow-hidden rounded-xl border", className)}>
      {/* ---------- liste ---------- */}
      <aside
        className={cn(
          "flex min-h-0 w-full flex-col border-r md:w-80 md:shrink-0 lg:w-96",
          selected && "hidden md:flex",
        )}
        aria-label={t("inbox.conversations")}
      >
        <div className="grid gap-3 border-b p-3">
          <div className="flex items-center gap-2">
            <Tabs value={filter} onValueChange={(v) => onFilterChange(v as Filter)} className="min-w-0 flex-1">
              <TabsList className="w-full">
                <TabsTrigger value="all">{t("inbox.all")}</TabsTrigger>
                <TabsTrigger value="unread">
                  {t("inbox.unread")}
                  {unreadCount > 0 && (
                    <span className="bg-primary text-primary-foreground grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-semibold tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>
            </Tabs>
            {action}
          </div>
          <div className="relative">
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("inbox.search")}
              className="pl-8"
              aria-label={t("inbox.search")}
            />
          </div>
          {filters}
        </div>
        {visible.length === 0 ? (
          <p className="text-muted-foreground grid flex-1 place-items-center p-6 text-center text-sm">
            {query ? t("inbox.noMatch") : filter === "unread" ? t("inbox.noUnread") : t("inbox.empty")}
          </p>
        ) : (
          <ul className="min-h-0 flex-1 overflow-y-auto p-2">
            {visible.map((c) => (
              <ConversationRow
                key={c.id}
                conversation={c}
                perspective={perspective}
                active={c.id === selectedId}
                typing={typing.has(c.id)}
                onSelect={() => onSelect(c.id)}
              />
            ))}
          </ul>
        )}
      </aside>

      {/* ---------- fil ---------- */}
      {selected ? (
        <Thread conversation={selected} perspective={perspective} onBack={() => onSelect(null)} />
      ) : (
        <div className="text-muted-foreground hidden flex-1 flex-col items-center justify-center gap-3 p-6 text-center md:flex">
          <span className="bg-muted grid size-14 place-items-center rounded-full">
            <MessageSquareText className="size-7" />
          </span>
          <p className="text-foreground font-medium">{t("inbox.selectPrompt")}</p>
          {emptyHint && <p className="max-w-sm text-sm">{emptyHint}</p>}
        </div>
      )}
    </div>
  );
}
