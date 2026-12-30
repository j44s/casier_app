"use client";

import {
  Archive,
  Ban,
  CalendarRange,
  Inbox,
  Mail,
  MailOpen,
  Paperclip,
  PenSquare,
  RefreshCw,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useServices } from "@casier/account/lib/access-store";
import { dateGroup, formatRelative } from "@casier/core/dates";
import { Button } from "@casier/ui/components/button";
import { Checkbox } from "@casier/ui/components/checkbox";
import { Initials } from "@casier/ui/components/initials";
import { Input } from "@casier/ui/components/input";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@casier/ui/components/select";
import { cn } from "@casier/ui/lib/utils";

import { useEmailSettings } from "../application/use-email-settings";
import type { EmailSettings } from "../domain/settings";
import { useEmails } from "../application/use-emails";
import { type Email, type FolderId, type Person, snippetOf } from "../domain/email";
import { type ComposeRequest, ComposerDialog } from "./composer-dialog";
import { EmailDetail } from "./email-detail";
import { IconAction } from "@casier/ui/custom/icon-action";
import { LabelMenu } from "./email-actions";
import { LabelChip, LabelDot } from "./label-chip";
import { foldText } from "@casier/core/text";

/* ---------- vues : dossiers, messages suivis, libellés ---------- */

/** « inbox », « starred » ou « label:<id> ». */
type View = FolderId | "starred" | `label:${string}`;

/** Dossiers du sélecteur, dans l'ordre ; leur nom est traduit (`folders.<id>`). */
const FOLDER_VIEWS: { id: FolderId | "starred"; icon: LucideIcon }[] = [
  { id: "inbox", icon: Inbox },
  { id: "starred", icon: Star },
  { id: "sent", icon: Send },
  { id: "archive", icon: Archive },
  { id: "spam", icon: ShieldAlert },
  { id: "trash", icon: Trash2 },
];

const inView = (e: Email, view: View) => {
  if (view === "starred") return e.starred && e.folder !== "trash" && e.folder !== "spam";
  if (view.startsWith("label:")) return e.labels.includes(view.slice(6)) && e.folder !== "trash" && e.folder !== "spam";
  return e.folder === view;
};

/* ---------- filtres ---------- */

type Period = "all" | "7" | "30";
/** Périodes proposées et la clé de leur libellé. */
const PERIODS = [
  { value: "all", key: "all" },
  { value: "7", key: "last7" },
  { value: "30", key: "last30" },
] as const satisfies readonly { value: Period; key: string }[];

type Filters = { unread: boolean; starred: boolean; attachments: boolean; period: Period; query: string };

/** Paramètre d'adresse qui ouvre la boîte de réception filtrée sur les non lus (lien « E-mails non lus » de l'accueil). */
const UNREAD_PARAM = { name: "filtre", value: "non-lus" } as const;
const NO_FILTERS: Filters = { unread: false, starred: false, attachments: false, period: "all", query: "" };

function matches(e: Email, f: Filters, now: number) {
  if (f.unread && e.read) return false;
  if (f.starred && !e.starred) return false;
  if (f.attachments && !e.attachments.length) return false;
  if (f.period !== "all" && now - new Date(e.at).getTime() > Number(f.period) * 86_400_000) return false;
  const q = foldText(f.query.trim());
  if (!q) return true;
  const people = [e.from, ...e.to].map((p) => `${p.name} ${p.email}`).join(" ");
  return foldText(`${people} ${e.subject} ${e.body} ${e.attachments.map((a) => a.name).join(" ")}`).includes(q);
}

function FilterChip({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      aria-pressed={active}
      onClick={onClick}
      className={cn("h-8 rounded-full", {
        "border-primary/40 bg-primary/10 text-primary": active,
        "border-dashed": !active,
      })}
    >
      <Icon />
      {label}
    </Button>
  );
}

/* ---------- ligne de la liste ---------- */

const nameOf = (p: Person) => p.name || p.email;

function EmailRow({
  email,
  settings,
  active,
  checked,
  sent,
  canSort,
  onOpen,
  onCheck,
  onStar,
}: {
  email: Email;
  settings: EmailSettings;
  active: boolean;
  checked: boolean;
  sent: boolean;
  canSort: boolean;
  onOpen: () => void;
  onCheck: (on: boolean) => void;
  onStar: () => void;
}) {
  const { t } = useTranslation(["email", "common"]);
  const locale = useLocale();
  const compact = settings.density === "compact";
  const unread = !email.read;
  const who = sent ? t("mailbox.sentTo", { names: email.to.map(nameOf).join(", ") }) : nameOf(email.from);
  const labels = settings.labels.filter((l) => email.labels.includes(l.id));
  return (
    <li
      className={cn(
        "group relative flex items-start gap-2 border-b px-3 transition-colors last:border-b-0",
        { "py-1.5": compact, "py-3": !compact },
        {
          "bg-primary/10": active,
          "bg-primary/5": !active && checked,
          "bg-card hover:bg-muted": !active && !checked && unread,
          "bg-muted/30 hover:bg-muted": !active && !checked && !unread,
        },
      )}
    >
      {unread && <span aria-hidden className="bg-primary absolute inset-y-2 left-0 w-0.5 rounded-full" />}
      <span className={cn("flex shrink-0 items-center gap-1", { "h-6": compact, "h-10": !compact })}>
        <Checkbox
          checked={checked}
          onCheckedChange={(v) => onCheck(Boolean(v))}
          aria-label={t("mailbox.select", { subject: email.subject })}
          className="z-[1]"
        />
        {canSort && (
          <button
            type="button"
            onClick={onStar}
            aria-label={email.starred ? t("actions.unfollow") : t("actions.follow")}
            aria-pressed={email.starred}
            className="hover:bg-foreground/10 relative z-[1] grid size-7 place-items-center rounded-md"
          >
            <Star
              className={cn("size-4", {
                "fill-amber-400 text-amber-500": email.starred,
                "text-muted-foreground/60 group-hover:text-muted-foreground": !email.starred,
              })}
            />
          </button>
        )}
      </span>
      {!compact && (
        <Initials
          name={sent ? nameOf(email.to[0] ?? email.from) : nameOf(email.from)}
          className="size-10 text-sm ring-0"
        />
      )}

      {/* Le bouton couvre toute la ligne (sauf la case et l'étoile, au-dessus). */}
      <button
        type="button"
        onClick={onOpen}
        aria-current={active ? "true" : undefined}
        className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] text-left after:absolute after:inset-0"
      >
        {compact ? (
          <span className="flex h-6 min-w-0 items-center gap-3 text-sm">
            <span
              className={cn("w-40 shrink-0 truncate", { "font-semibold": unread, "text-muted-foreground": !unread })}
            >
              {who}
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              {labels.map((l) => (
                <LabelChip key={l.id} label={l} />
              ))}
              <span className={cn("truncate", unread && "font-semibold")}>{email.subject}</span>
              {settings.snippets && (
                <span className="text-muted-foreground min-w-0 truncate">— {snippetOf(email.body)}</span>
              )}
            </span>
            {email.attachments.length > 0 && <Paperclip className="text-muted-foreground size-3.5 shrink-0" />}
            <span
              className={cn("shrink-0 text-xs tabular-nums", {
                "text-foreground font-semibold": unread,
                "text-muted-foreground": !unread,
              })}
            >
              {formatRelative(email.at, new Date(), locale)}
            </span>
          </span>
        ) : (
          <span className="grid min-w-0 gap-0.5">
            <span className="flex min-w-0 items-baseline justify-between gap-2">
              <span className={cn("truncate text-sm", { "font-semibold": unread, "font-medium": !unread })}>{who}</span>
              <span
                className={cn("flex shrink-0 items-center gap-1 text-[11px] tabular-nums", {
                  "text-primary font-semibold": unread,
                  "text-muted-foreground": !unread,
                })}
              >
                {email.attachments.length > 0 && <Paperclip className="text-muted-foreground size-3" />}
                {formatRelative(email.at, new Date(), locale)}
              </span>
            </span>
            <span className={cn("truncate text-sm", { "font-semibold": unread, "text-foreground/90": !unread })}>
              {email.subject}
            </span>
            {settings.snippets && (
              <span className="text-muted-foreground truncate text-xs">{snippetOf(email.body)}</span>
            )}
            {labels.length > 0 && (
              <span className="mt-1 flex flex-wrap gap-1">
                {labels.map((l) => (
                  <LabelChip key={l.id} label={l} />
                ))}
              </span>
            )}
          </span>
        )}
      </button>
    </li>
  );
}

/* ---------- boîte ---------- */

/**
 * Boîte e-mail : dossiers et libellés à gauche, liste filtrable au centre, message ouvert à droite
 * (volet de lecture) ou à la place de la liste, selon les réglages. Sur mobile, l'un après l'autre.
 */
export function Mailbox({ onOpenSettings }: { onOpenSettings: (section?: string) => void }) {
  const { t } = useTranslation(["email", "common"]);
  const locale = useLocale();
  const { can } = useServices();
  const canWrite = can("email", "create");
  const canSort = can("email", "update");
  const canDelete = can("email", "delete");
  const { settings } = useEmailSettings();
  const { emails, markRead, setStarred, move, deleteForever, receive } = useEmails();

  const [view, setView] = useState<View>("inbox");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [compose, setCompose] = useState<ComposeRequest | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Arrivée par `/emails?filtre=non-lus` : boîte de réception, filtre « Non lus » activé ; l'adresse est ensuite
  // nettoyée (le filtre reste un réglage de l'écran, qu'on peut retirer d'un clic).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get(UNREAD_PARAM.name) !== UNREAD_PARAM.value) return;
    setView("inbox");
    setFilters({ ...NO_FILTERS, unread: true });
    params.delete(UNREAD_PARAM.name);
    history.replaceState(null, "", `${window.location.pathname}${params.size ? `?${params}` : ""}`);
  }, []);

  const viewName = (v: View) =>
    v.startsWith("label:")
      ? (settings.labels.find((l) => `label:${l.id}` === v)?.name ?? t("mailbox.labelFallback"))
      : t(`folders.${v as FolderId | "starred"}`);

  const changeView = (next: View) => {
    setView(next);
    setOpenId(null);
    setChecked(new Set());
  };

  // Liste de la vue, filtrée ; le message ouvert y reste même s'il ne correspond plus (ex. : « Non lus »).
  const inCurrentView = useMemo(() => emails.filter((e) => inView(e, view)), [emails, view]);
  const visible = useMemo(() => {
    const now = Date.now();
    return inCurrentView.filter((e) => e.id === openId || matches(e, filters, now));
  }, [inCurrentView, filters, openId]);
  const open = emails.find((e) => e.id === openId) ?? null;
  const selection = visible.filter((e) => checked.has(e.id));
  const filtered =
    filters.unread || filters.starred || filters.attachments || filters.period !== "all" || filters.query.trim() !== "";

  // Ouvrir un message le marque comme lu.
  useEffect(() => {
    if (open && !open.read) markRead([open.id]);
  }, [open, markRead]);

  // Compteurs de la navigation : non lus (réception, indésirables, libellés), total ailleurs.
  const counts = useMemo(() => {
    const map = new Map<View, number>();
    const views: View[] = [...FOLDER_VIEWS.map((v) => v.id), ...settings.labels.map((l) => `label:${l.id}` as const)];
    for (const v of views) {
      const list = emails.filter((e) => inView(e, v));
      map.set(
        v,
        v === "inbox" || v === "spam" || v.startsWith("label:")
          ? list.filter((e) => !e.read).length
          : v === "trash" || v === "starred"
            ? list.length
            : 0,
      );
    }
    return map;
  }, [emails, settings.labels]);

  const refresh = async () => {
    setRefreshing(true);
    const email = await receive();
    setRefreshing(false);
    if (!email) return;
    const where = email.folder === "inbox" ? "inbox" : email.folder === "spam" ? "spam" : "archive";
    toast.success(t(`mailbox.received.${where}`), {
      description: t("mailbox.received.description", { name: nameOf(email.from), subject: email.subject }),
      action:
        email.folder === "inbox"
          ? undefined
          : { label: t("mailbox.received.show"), onClick: () => changeView(email.folder) },
    });
  };

  /** « 3 messages archivés ». */
  const done = (what: "archived" | "moved" | "reported" | "deletedForever" | "trashed") => (count: number) =>
    t(`mailbox.bulk.${what}`, { count });
  const bulk = (fn: (ids: string[]) => void, message?: (n: number) => string) => {
    const ids = selection.map((e) => e.id);
    fn(ids);
    if (openId && ids.includes(openId)) setOpenId(null);
    setChecked(new Set());
    if (message) toast.success(message(ids.length));
  };

  const allChecked = visible.length > 0 && selection.length === visible.length;
  const pane = settings.readingPane;
  const sentView = view === "sent";

  /* ---------- liste ---------- */
  const today = new Date();
  const viewOptions = [
    ...FOLDER_VIEWS.map((v) => ({
      value: v.id as View,
      label: t(`folders.${v.id}`),
      icon: <v.icon />,
      count: counts.get(v.id) ?? 0,
    })),
    ...settings.labels.map((l) => ({
      value: `label:${l.id}` as View,
      label: l.name,
      icon: <LabelDot hue={l.hue} className="mx-0.5" />,
      count: counts.get(`label:${l.id}`) ?? 0,
    })),
  ];

  const list = (
    <section
      aria-label={viewName(view)}
      className={cn("flex min-h-0 min-w-0 flex-col", {
        "w-full md:w-96 md:shrink-0 md:border-r xl:w-[28rem]": pane === "right",
        "flex-1": pane !== "right",
        "hidden md:flex": open && pane === "right",
        hidden: open && pane !== "right",
      })}
    >
      <div className="grid gap-2 border-b p-3">
        {/* Dossier ou libellé affiché, et rédaction d'un nouveau message. */}
        <div className="flex gap-2">
          <Select items={viewOptions} value={view} onValueChange={(v) => v && changeView(v as View)}>
            <SelectTrigger className="min-w-0 flex-1" aria-label={t("mailbox.viewPicker")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectGroup>
                <SelectLabel>{t("mailbox.folders")}</SelectLabel>
                {viewOptions.slice(0, FOLDER_VIEWS.length).map((o) => (
                  <ViewItem key={o.value} {...o} />
                ))}
              </SelectGroup>
              {settings.labels.length > 0 && (
                <>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>{t("mailbox.labels")}</SelectLabel>
                    {viewOptions.slice(FOLDER_VIEWS.length).map((o) => (
                      <ViewItem key={o.value} {...o} />
                    ))}
                  </SelectGroup>
                </>
              )}
            </SelectContent>
          </Select>
          {canSort && (
            <IconAction
              label={t("mailbox.manage")}
              variant="outline"
              size="icon"
              onClick={() => onOpenSettings("libelles")}
            >
              <Settings2 />
            </IconAction>
          )}
          {canWrite && (
            // Écran large seulement ; sur tablette et mobile, bouton flottant (plus bas).
            <Button className="hidden lg:inline-flex" onClick={() => setCompose({ mode: "new", to: [], subject: "" })}>
              <PenSquare /> {t("mailbox.newMessage")}
            </Button>
          )}
        </div>
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            value={filters.query}
            onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
            placeholder={t("mailbox.searchIn", { view: viewName(view).toLowerCase() })}
            aria-label={t("mailbox.searchLabel")}
            className="pl-8"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <FilterChip
            icon={Mail}
            label={t("mailbox.filters.unread")}
            active={filters.unread}
            onClick={() => setFilters((f) => ({ ...f, unread: !f.unread }))}
          />
          {view !== "starred" && (
            <FilterChip
              icon={Star}
              label={t("mailbox.filters.starred")}
              active={filters.starred}
              onClick={() => setFilters((f) => ({ ...f, starred: !f.starred }))}
            />
          )}
          <FilterChip
            icon={Paperclip}
            label={t("mailbox.filters.attachments")}
            active={filters.attachments}
            onClick={() => setFilters((f) => ({ ...f, attachments: !f.attachments }))}
          />
          <Select
            items={PERIODS.map((p) => ({ value: p.value, label: t(`mailbox.periods.${p.key}`) }))}
            value={filters.period}
            onValueChange={(v) => setFilters((f) => ({ ...f, period: (v ?? "all") as Period }))}
          >
            <SelectTrigger
              size="sm"
              aria-label={t("common:filters.period")}
              className={cn("h-8 rounded-full", {
                "border-primary/40 bg-primary/10 text-primary": filters.period !== "all",
                "border-dashed": filters.period === "all",
              })}
            >
              <CalendarRange />
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {PERIODS.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {t(`mailbox.periods.${p.key}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {filtered && (
            <Button variant="ghost" size="sm" className="h-8" onClick={() => setFilters(NO_FILTERS)}>
              <X /> {t("mailbox.filters.clear")}
            </Button>
          )}
        </div>
      </div>

      {/* Barre d'actions : sélection, actions groupées, actualisation. */}
      <div className="flex h-11 shrink-0 items-center gap-1 border-b px-3">
        <Checkbox
          checked={allChecked}
          indeterminate={selection.length > 0 && !allChecked}
          disabled={!visible.length}
          onCheckedChange={(on) => setChecked(on ? new Set(visible.map((e) => e.id)) : new Set())}
          aria-label={t("mailbox.selectAll")}
          className="mr-2"
        />
        {selection.length > 0 ? (
          <>
            <span className="text-muted-foreground mr-1 text-xs tabular-nums">
              {t("common:filters.selected", { count: selection.length })}
            </span>
            {canSort && view === "inbox" && (
              <IconAction
                label={t("actions.archive")}
                onClick={() => bulk((ids) => move(ids, "archive"), done("archived"))}
              >
                <Archive />
              </IconAction>
            )}
            {canSort && (view === "archive" || view === "spam" || view === "trash") && (
              <IconAction label={t("actions.restore")} onClick={() => bulk((ids) => move(ids, "inbox"), done("moved"))}>
                <Inbox />
              </IconAction>
            )}
            {canSort && view !== "spam" && view !== "sent" && view !== "trash" && (
              <IconAction
                label={t("actions.reportSpam")}
                onClick={() => bulk((ids) => move(ids, "spam"), done("reported"))}
              >
                <Ban />
              </IconAction>
            )}
            {canDelete && (
              <IconAction
                label={view === "trash" ? t("actions.deleteForever") : t("common:actions.delete")}
                onClick={() =>
                  view === "trash"
                    ? bulk(deleteForever, done("deletedForever"))
                    : bulk((ids) => move(ids, "trash"), done("trashed"))
                }
              >
                <Trash2 />
              </IconAction>
            )}
            {canSort && (
              <>
                {selection.some((e) => !e.read) ? (
                  <IconAction label={t("actions.markRead")} onClick={() => bulk((ids) => markRead(ids, true))}>
                    <MailOpen />
                  </IconAction>
                ) : (
                  <IconAction label={t("actions.markUnread")} onClick={() => bulk((ids) => markRead(ids, false))}>
                    <Mail />
                  </IconAction>
                )}
                <LabelMenu emails={selection} onManage={() => onOpenSettings("libelles")} />
              </>
            )}
          </>
        ) : (
          <>
            <IconAction label={t("mailbox.refresh")} onClick={refresh} disabled={refreshing}>
              <RefreshCw className={cn(refreshing && "animate-spin")} />
            </IconAction>
            {canDelete && view === "trash" && inCurrentView.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                onClick={() => {
                  deleteForever(inCurrentView.map((e) => e.id));
                  setOpenId(null);
                  toast.success(t("mailbox.trashEmptied"));
                }}
              >
                {t("mailbox.emptyTrash")}
              </Button>
            )}
            <span className="text-muted-foreground ml-auto text-xs tabular-nums">
              {t("messageCount", { count: visible.length })}
            </span>
          </>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="text-muted-foreground grid flex-1 place-content-center gap-2 p-6 text-center text-sm">
          <span className="bg-muted mx-auto grid size-12 place-items-center rounded-full">
            <Inbox className="size-6" />
          </span>
          {filtered ? (
            <>
              <p>{t("mailbox.noMatch")}</p>
              <Button variant="link" size="sm" onClick={() => setFilters(NO_FILTERS)}>
                {t("mailbox.clearFilters")}
              </Button>
            </>
          ) : (
            <p>{t("mailbox.emptyView", { view: viewName(view) })}</p>
          )}
        </div>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {visible.map((e, i) => {
            const group = dateGroup(e.at, today, locale);
            const showGroup = i === 0 || dateGroup(visible[i - 1]!.at, today, locale) !== group;
            return (
              <EmailGroup key={e.id} title={showGroup ? group : null}>
                <EmailRow
                  email={e}
                  settings={settings}
                  active={e.id === openId}
                  checked={checked.has(e.id)}
                  sent={sentView || e.folder === "sent"}
                  canSort={canSort}
                  onOpen={() => setOpenId(e.id)}
                  onCheck={(on) =>
                    setChecked((s) => {
                      const n = new Set(s);
                      if (on) n.add(e.id);
                      else n.delete(e.id);
                      return n;
                    })
                  }
                  onStar={() => setStarred([e.id], !e.starred)}
                />
              </EmailGroup>
            );
          })}
        </ul>
      )}
    </section>
  );

  /* ---------- détail ---------- */
  const detail = open ? (
    <EmailDetail
      key={open.id}
      email={open}
      onBack={() => setOpenId(null)}
      onClose={() => setOpenId(null)}
      onCompose={setCompose}
      onManageLabels={() => onOpenSettings("libelles")}
    />
  ) : pane === "right" ? (
    <div className="text-muted-foreground hidden flex-1 flex-col items-center justify-center gap-3 p-6 text-center md:flex">
      <span className="bg-muted grid size-14 place-items-center rounded-full">
        <Mail className="size-7" />
      </span>
      <p className="text-foreground font-medium">{t("mailbox.selectPrompt")}</p>
      <p className="max-w-sm text-sm">
        {t("mailbox.rulesHint.before")}{" "}
        <button
          type="button"
          className="text-primary underline-offset-4 hover:underline"
          onClick={() => onOpenSettings("regles")}
        >
          {t("mailbox.rulesHint.link")}
        </button>
        {t("mailbox.rulesHint.after")}
      </p>
    </div>
  ) : null;

  return (
    <>
      <div className="bg-card flex h-[calc(100svh-10rem)] min-h-[560px] overflow-hidden rounded-xl border">
        {list}
        {detail}
      </div>
      {/* Tablette et mobile : bouton flottant en bas à droite, masqué pendant la lecture d'un message. */}
      {canWrite && !open && (
        <Button
          size="icon-lg"
          aria-label={t("mailbox.newMessage")}
          title={t("mailbox.newMessage")}
          onClick={() => setCompose({ mode: "new", to: [], subject: "" })}
          className="fixed right-5 bottom-5 z-20 size-14 rounded-full shadow-lg lg:hidden [&_svg:not([class*='size-'])]:size-5"
        >
          <PenSquare />
        </Button>
      )}
      <ComposerDialog request={compose} onClose={() => setCompose(null)} />
    </>
  );
}

/** Dossier ou libellé dans le sélecteur, avec son compteur. */
function ViewItem({ value, label, icon, count }: { value: View; label: string; icon: React.ReactNode; count: number }) {
  return (
    <SelectItem value={value}>
      {icon}
      <span className="flex-1">{label}</span>
      {count > 0 && <span className="text-muted-foreground text-xs tabular-nums">{count}</span>}
    </SelectItem>
  );
}

/** Ligne précédée, le cas échéant, de l'intitulé de son groupe de dates. */
function EmailGroup({ title, children }: { title: string | null; children: React.ReactNode }) {
  return (
    <>
      {title && (
        <li
          aria-hidden
          className="bg-muted/60 text-muted-foreground sticky top-0 z-[2] border-b px-3 py-1 text-[11px] font-medium tracking-wide uppercase backdrop-blur"
        >
          {title}
        </li>
      )}
      {children}
    </>
  );
}
