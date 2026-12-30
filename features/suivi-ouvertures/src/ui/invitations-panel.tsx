"use client";

import { AlertTriangle, ChevronDown, Mail, Send, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { foldText } from "@casier/core/text";

import { EmptyState, SearchField, TablePagination, usePagination } from "@casier/ui/components/data-table";
import { Initials } from "@casier/ui/components/initials";
import { StatusBadge } from "@casier/ui/custom/status-badge";
import { useFormatDay } from "./shared";
import { Button } from "@casier/ui/components/button";
import { Checkbox } from "@casier/ui/components/checkbox";
import { Input } from "@casier/ui/components/input";
import { ToggleGroup, ToggleGroupItem } from "@casier/ui/components/toggle-group";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import {
  type Invitation,
  invitationInfo,
  type InvitationStatus,
  INVITATION_STATUSES,
  type Recipient,
} from "../domain/openings";
import { cn } from "@casier/ui/lib/utils";
import { isValidEmail } from "@casier/core/validation";

type StatusFilter = "toutes" | InvitationStatus;

export function InvitationsPanel({
  invitations,
  onChange,
}: {
  invitations: Invitation[];
  onChange: (list: Invitation[]) => void;
}) {
  const { t } = useTranslation(["suivi-ouvertures", "common"]);
  const formatDay = useFormatDay();
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState<StatusFilter>("toutes");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const q = foldText(query.trim());
  const base = invitations.filter(
    (i) => (!q || foldText(`${i.fileNumber} ${i.name}`).includes(q)) && (!date || i.date === date),
  );
  const filtered = base
    .filter((i) => status === "toutes" || i.status === status)
    .sort((a, b) => b.date.localeCompare(a.date));
  const pagination = usePagination(filtered, 10);

  // Seules les invitations non envoyées se sélectionnent.
  const selectable = filtered.filter((i) => i.status !== "envoyee");
  const selection = invitations.filter((i) => selected.has(i.id));
  const allSelected = selectable.length > 0 && selectable.every((i) => selected.has(i.id));
  const someSelected = selectable.some((i) => selected.has(i.id));
  const ready = invitations.filter((i) => i.status === "prete");

  const send = (list: Invitation[]) => {
    const ok = list.filter((i) => i.status === "prete");
    const ko = list.length - ok.length;
    if (ok.length) {
      const ids = new Set(ok.map((i) => i.id));
      onChange(invitations.map((i) => (ids.has(i.id) ? { ...i, status: "envoyee" } : i)));
      toast.success(t("invitations.sent", { count: ok.length }), {
        description: ko ? t("invitations.notSent", { count: ko }) : t("simulation"),
      });
    } else if (ko) {
      toast.error(t("invitations.noneSent"), { description: t("invitations.noneSentHint") });
    }
    setSelected(new Set());
  };

  const remove = (inv: Invitation) => {
    onChange(invitations.filter((i) => i.id !== inv.id));
    setSelected((s) => {
      const n = new Set(s);
      n.delete(inv.id);
      return n;
    });
    toast.success(t("invitations.deleted"), { description: `${inv.fileNumber} – ${inv.name}` });
  };

  const fixRecipient = (inv: Invitation, recipientId: string, email: string) => {
    const recipients: Recipient[] = inv.recipients.map((r) =>
      r.id === recipientId ? { ...r, email, error: undefined } : r,
    );
    const next: Invitation = {
      ...inv,
      recipients,
      status: recipients.some((r) => r.error) ? "erreur" : "prete",
    };
    onChange(invitations.map((i) => (i.id === inv.id ? next : i)));
    toast.success(t("invitations.fixed"), {
      description: next.status === "prete" ? t("invitations.fixedHint") : undefined,
    });
  };

  const toggle = (set: Set<string>, id: string) => {
    const n = new Set(set);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  };

  return (
    <div className="grid content-start gap-4">
      <div className="bg-background/90 sticky top-26 z-[5] grid gap-3 border-b py-3 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <SearchField
              value={query}
              onChange={(v) => {
                setQuery(v);
                pagination.resetPage();
              }}
              placeholder={t("invitations.search")}
              className="sm:w-64"
            />
            <div className="flex items-center gap-1">
              <Input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  pagination.resetPage();
                }}
                aria-label={t("invitations.date")}
                className={cn("h-9 w-40", !date && "text-muted-foreground")}
              />
              {date && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("invitations.clearDate")}
                  onClick={() => setDate("")}
                >
                  <X />
                </Button>
              )}
            </div>
            <ToggleGroup
              value={[status]}
              onValueChange={(v) => {
                if (!v[0]) return;
                setStatus(v[0] as StatusFilter);
                pagination.resetPage();
              }}
              aria-label={t("invitations.filterByStatus")}
              variant="outline"
            >
              {(["toutes", ...INVITATION_STATUSES.map((x) => x.value)] as const).map((value) => (
                <ToggleGroupItem key={value} value={value} size="sm" className="gap-1.5 px-3">
                  {value === "toutes" ? t("invitations.all") : t(`invitations.status.${value}`)}
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {value === "toutes" ? base.length : base.filter((i) => i.status === value).length}
                  </span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <Button disabled={!ready.length} onClick={() => send(ready)}>
            <Send /> {ready.length ? t("invitations.sendAllCount", { total: ready.length }) : t("invitations.sendAll")}
          </Button>
        </div>

        {selection.length > 0 && (
          <div className="bg-primary/5 border-primary/20 flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2 text-sm">
            <span className="font-medium">{t("invitations.selected", { count: selection.length })}</span>
            <Button size="sm" onClick={() => send(selection)}>
              <Send /> {t("invitations.send")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              {t("invitations.deselect")}
            </Button>
          </div>
        )}
      </div>

      {filtered.length ? (
        <div className="bg-card overflow-hidden rounded-xl border">
          <div className="bg-muted/40 text-muted-foreground flex items-center gap-3 border-b px-4 py-2.5 text-sm font-medium">
            <Checkbox
              checked={allSelected}
              indeterminate={someSelected && !allSelected}
              disabled={!selectable.length}
              onCheckedChange={(on) =>
                setSelected((s) => {
                  const n = new Set(s);
                  selectable.forEach((i) => (on ? n.add(i.id) : n.delete(i.id)));
                  return n;
                })
              }
              aria-label={t("invitations.selectAll")}
            />
            <span className="flex-1">{t("invitations.columns.dossier")}</span>
            <span className="hidden w-28 sm:block">{t("invitations.columns.date")}</span>
            <span className="w-28">{t("invitations.columns.status")}</span>
            <span className="w-20" />
          </div>
          <ul className="divide-y">
            {pagination.rows.map((inv) => {
              const info = invitationInfo(inv.status);
              const isOpen = expanded.has(inv.id);
              const panelId = `invitation-${inv.id}`;
              const error = inv.recipients.find((r) => r.error)?.error;
              return (
                <li key={inv.id} className={cn(inv.status === "erreur" && "bg-destructive/[0.03]")}>
                  <div className="flex items-center gap-3 px-4 py-3">
                    <Checkbox
                      checked={selected.has(inv.id)}
                      disabled={inv.status === "envoyee"}
                      onCheckedChange={() => setSelected((s) => toggle(s, inv.id))}
                      aria-label={t("invitations.select", { fileNumber: inv.fileNumber, name: inv.name })}
                    />
                    <button
                      type="button"
                      className="grid min-w-0 flex-1 text-left"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setExpanded((s) => toggle(s, inv.id))}
                    >
                      <span className="truncate font-medium">
                        <span className="text-muted-foreground font-mono text-xs">{inv.fileNumber}</span> {inv.name}
                      </span>
                      <span className="text-muted-foreground truncate text-xs">
                        {t("invitations.recipients", { count: inv.recipients.length })}
                        {inv.status === "erreur" && error && ` · ${t(`invitations.recipientError.${error}`)}`}
                      </span>
                    </button>
                    <span className="text-muted-foreground hidden w-28 text-sm tabular-nums sm:block">
                      {formatDay(inv.date)}
                    </span>
                    <span className="w-28">
                      <StatusBadge dot tone={info.tone}>
                        {t(`invitations.status.${info.value}`)}
                      </StatusBadge>
                    </span>
                    <span className="flex w-20 justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("invitations.delete", { fileNumber: inv.fileNumber })}
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => remove(inv)}
                      >
                        <Trash2 />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={isOpen ? t("invitations.hideRecipients") : t("invitations.showRecipients")}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setExpanded((s) => toggle(s, inv.id))}
                      >
                        <ChevronDown className={cn("transition-transform", isOpen && "rotate-180")} />
                      </Button>
                    </span>
                  </div>
                  {isOpen && (
                    <ul id={panelId} className="grid gap-2 px-4 pb-4 sm:pl-11">
                      {inv.recipients.map((r) => (
                        <RecipientRow key={r.id} recipient={r} onFix={(email) => fixRecipient(inv, r.id, email)} />
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          <TablePagination pagination={pagination} itemLabel={t("invitations.itemLabel")} />
        </div>
      ) : (
        <EmptyState title={t("invitations.empty")} />
      )}
    </div>
  );
}

function RecipientRow({ recipient: r, onFix }: { recipient: Recipient; onFix: (email: string) => void }) {
  const { t } = useTranslation(["suivi-ouvertures", "common"]);
  const [email, setEmail] = useState(r.email);
  const [touched, setTouched] = useState(false);
  const invalid = !isValidEmail(email.trim());

  return (
    <li
      className={cn(
        "bg-background flex flex-wrap items-center gap-3 rounded-lg border p-3",
        r.error && "border-destructive/40",
      )}
    >
      <Initials name={r.name} />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-sm font-medium">{r.name}</span>
        {r.error ? (
          <span className="text-destructive flex items-center gap-1 text-xs">
            <AlertTriangle className="size-3" /> {t(`invitations.recipientError.${r.error}`)}
            {r.email && <span className="text-muted-foreground">: {r.email}</span>}
          </span>
        ) : (
          <span className="text-muted-foreground flex items-center gap-1 truncate text-xs">
            <Mail className="size-3" /> {r.email}
          </span>
        )}
      </div>
      {r.error && (
        <form
          className="flex w-full items-start gap-2 sm:w-auto"
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (!invalid) onFix(email.trim());
          }}
        >
          <div className="grid gap-1">
            <Input
              type="email"
              value={email}
              placeholder={t("invitations.emailPlaceholder")}
              aria-label={t("invitations.newEmail", { name: r.name })}
              aria-invalid={touched && invalid}
              onChange={(e) => setEmail(e.target.value)}
              className="h-8 w-full sm:w-60"
            />
            {touched && invalid && <span className="text-destructive text-xs">{t("common:validation.email")}</span>}
          </div>
          <Button type="submit" size="sm">
            {t("invitations.fix")}
          </Button>
        </form>
      )}
    </li>
  );
}
