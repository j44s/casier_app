"use client";

import { CalendarDays, ChevronRight, FileInput, KeyRound, MailCheck, Send, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { today } from "@casier/core/dates";
import { foldText } from "@casier/core/text";

import {
  EmptyState,
  FilterBar,
  SearchField,
  type Sort,
  SortableHead,
  sortRows,
  TablePagination,
  usePagination,
} from "@casier/ui/components/data-table";
import { Initials } from "@casier/ui/components/initials";
import { StatusBadge, type StatusTone } from "@casier/ui/custom/status-badge";
import { SheetSection, Steps, useFormatDay } from "./shared";
import { Badge } from "@casier/ui/components/badge";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@casier/ui/components/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import {
  activeOwners,
  type Dossier,
  dossierStage,
  type Owner,
  type OwnerStatus,
  type Stage,
  stageInfo,
  STAGES,
} from "../domain/openings";
import { cn } from "@casier/ui/lib/utils";
import { formatNumber } from "@casier/core/i18n";
import { isValidEmail } from "@casier/core/validation";

type Key = "fileNumber" | "name" | "owners" | "stage" | "importDate";

/** Couleur de l'état d'un propriétaire (libellé traduit : `ownerStatus.<état>`). */
const OWNER_TONE: Record<OwnerStatus, StatusTone> = {
  actif: "success",
  invite: "warning",
  "non-invite": "danger",
};

const ownerName = (o: Owner) => `${o.firstName} ${o.lastName}`;

export function DossiersPanel({ dossiers, onChange }: { dossiers: Dossier[]; onChange: (d: Dossier[]) => void }) {
  const { t } = useTranslation(["suivi-ouvertures", "common"]);
  const locale = useLocale();
  const formatDay = useFormatDay();
  const [query, setQuery] = useState("");
  const [stages, setStages] = useState<Stage[]>([]);
  const [sort, setSort] = useState<Sort<Key>>({ key: "fileNumber", dir: "asc" });
  const [openId, setOpenId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const counts = Object.fromEntries(
    STAGES.map((s) => [s.value, dossiers.filter((d) => dossierStage(d) === s.value).length]),
  ) as Record<Stage, number>;

  const q = foldText(query.trim());
  const filtered = dossiers.filter(
    (d) =>
      (!q || foldText(`${d.fileNumber} ${d.name}`).includes(q)) && (!stages.length || stages.includes(dossierStage(d))),
  );
  const pagination = usePagination(
    sortRows(filtered, sort, (d, k) =>
      k === "owners"
        ? d.owners.length
          ? // part d'inscrits, puis nombre de propriétaires (entier : tri numérique fiable)
            String(Math.round((activeOwners(d) / d.owners.length) * 1000) * 10 + d.owners.length)
          : ""
        : k === "stage"
          ? String(STAGES.findIndex((s) => s.value === dossierStage(d)))
          : d[k],
    ),
  );
  const hasFilters = Boolean(q || stages.length);
  const resetFilters = () => {
    setQuery("");
    setStages([]);
    pagination.resetPage();
  };

  const toggleStage = (s: Stage) => {
    setStages((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
    pagination.resetPage();
  };

  const current = dossiers.find((d) => d.id === openId) ?? null;
  const update = (d: Dossier) => onChange(dossiers.map((x) => (x.id === d.id ? d : x)));
  const open = (d: Dossier) => {
    setOpenId(d.id);
    setSheetOpen(true);
  };

  const head = (label: string, column: Key, className?: string) => (
    <SortableHead
      label={label}
      column={column}
      sort={sort}
      onSort={(s) => {
        setSort(s);
        pagination.resetPage();
      }}
      className={className}
    />
  );

  return (
    <div className="grid content-start gap-4">
      {/* Vue d'ensemble : un compteur par état, cliquable pour filtrer */}
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5" role="group" aria-label={t("dossiers.filterByStage")}>
        {[...STAGES].reverse().map((s) => {
          const active = stages.includes(s.value);
          const share = dossiers.length ? counts[s.value] / dossiers.length : 0;
          return (
            <button
              key={s.value}
              type="button"
              aria-pressed={active}
              onClick={() => toggleStage(s.value)}
              className={cn(
                "bg-card hover:border-foreground/25 grid gap-3 rounded-xl border p-4 text-left transition-colors",
                "focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]",
                active && "border-primary ring-primary/15 hover:border-primary ring-2",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <StatusBadge dot tone={s.tone}>
                  {t(`stages.${s.value}`)}
                </StatusBadge>
                <span className="text-muted-foreground text-xs tabular-nums">
                  {formatNumber(locale, share, { style: "percent", maximumFractionDigits: 0 })}
                </span>
              </span>
              <span className="text-3xl font-semibold tracking-tight tabular-nums">{counts[s.value]}</span>
              <span className="bg-muted h-1 overflow-hidden rounded-full">
                <span className={cn("block h-full rounded-full", s.bar)} style={{ width: `${share * 100}%` }} />
              </span>
            </button>
          );
        })}
      </div>

      <FilterBar count={t("dossiers.count", { count: filtered.length })}>
        <SearchField
          value={query}
          onChange={(v) => {
            setQuery(v);
            pagination.resetPage();
          }}
          placeholder={t("dossiers.search")}
        />
        {stages.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => toggleStage(s)}
            className="bg-muted hover:bg-muted/70 inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs"
            aria-label={t("common:filters.removeFilter", { label: t(`stages.${s}`) })}
          >
            {t(`stages.${s}`)} <span aria-hidden>×</span>
          </button>
        ))}
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            {t("common:actions.reset")}
          </Button>
        )}
      </FilterBar>

      {filtered.length ? (
        <div className="bg-card overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                {head(t("dossiers.columns.fileNumber"), "fileNumber", "w-36 pl-4")}
                {head(t("dossiers.columns.name"), "name")}
                {head(t("dossiers.columns.owners"), "owners", "w-64")}
                {head(t("dossiers.columns.stage"), "stage", "w-44")}
                {head(t("dossiers.columns.importDate"), "importDate", "hidden w-36 md:table-cell")}
                <TableHead className="w-12 pr-4">
                  <span className="sr-only">{t("dossiers.columns.detail")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map((d) => {
                const stage = stageInfo(dossierStage(d));
                const active = activeOwners(d);
                return (
                  <TableRow key={d.id} className="cursor-pointer" onClick={() => open(d)}>
                    <TableCell className="pl-4 font-mono text-xs tabular-nums">{d.fileNumber}</TableCell>
                    <TableCell>
                      <span className="font-medium">{d.name}</span>
                      <span className="text-muted-foreground ml-2 text-xs">{d.legalForm}</span>
                    </TableCell>
                    <TableCell>
                      {d.owners.length ? (
                        <div className="flex items-center gap-3">
                          <div className="flex -space-x-2">
                            {d.owners.map((o) => (
                              <Initials
                                key={o.id}
                                name={ownerName(o)}
                                className={cn("size-7 text-[10px]", o.status !== "actif" && "opacity-40 grayscale")}
                              />
                            ))}
                          </div>
                          <div className="grid min-w-0 flex-1 gap-1">
                            <span className="text-xs tabular-nums">
                              {t("dossiers.registered", { count: active, total: d.owners.length })}
                            </span>
                            <span className="bg-muted h-1 overflow-hidden rounded-full">
                              <span
                                className={cn("block h-full rounded-full", stage.bar)}
                                style={{ width: `${(active / d.owners.length) * 100}%` }}
                              />
                            </span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">{t("dossiers.noOwner")}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge dot tone={stage.tone}>
                        {t(`stages.${stage.value}`)}
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="hidden tabular-nums md:table-cell">{formatDay(d.importDate)}</TableCell>
                    <TableCell className="pr-4">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("dossiers.view", { name: d.name })}
                        onClick={(e) => {
                          e.stopPropagation();
                          open(d);
                        }}
                      >
                        <ChevronRight />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <TablePagination pagination={pagination} itemLabel={t("dossiers.itemLabel")} />
        </div>
      ) : (
        <EmptyState title={t("dossiers.empty")} onReset={hasFilters ? resetFilters : undefined} />
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
          {current && <DossierDetail key={current.id} dossier={current} onChange={update} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/* ---------- panneau latéral ---------- */

function DossierDetail({ dossier: d, onChange }: { dossier: Dossier; onChange: (d: Dossier) => void }) {
  const { t } = useTranslation(["suivi-ouvertures", "common"]);
  const formatDay = useFormatDay();
  const stage = stageInfo(dossierStage(d));
  const active = activeOwners(d);
  const toInvite = d.owners.filter((o) => o.status === "non-invite");
  const [adding, setAdding] = useState(false);

  const invite = (ids: string[], again = false) => {
    onChange({
      ...d,
      owners: d.owners.map((o) => (ids.includes(o.id) ? { ...o, status: "invite", invitedAt: today() } : o)),
    });
    toast.success(again ? t("remindSent") : t("dossier.invitationsSent", { count: ids.length }), {
      description: t("simulation"),
    });
  };

  const steps = [
    { label: t("dossier.steps.imported"), done: true, detail: formatDay(d.importDate) },
    {
      label: t("dossier.steps.owners"),
      done: d.owners.length > 0,
      detail: d.owners.length ? t("dossier.steps.ownersDetail", { count: d.owners.length }) : undefined,
    },
    {
      label: t("dossier.steps.invitations"),
      done: d.owners.length > 0 && toInvite.length === 0,
      detail: toInvite.length ? t("dossier.steps.toSend", { total: toInvite.length }) : undefined,
    },
    {
      label: t("dossier.steps.access"),
      done: d.owners.length > 0 && active === d.owners.length,
      detail: d.owners.length ? t("dossier.steps.registered", { active, total: d.owners.length }) : undefined,
    },
  ];

  // Historique reconstitué à partir des dates connues, du plus récent au plus ancien.
  const events = [
    { date: d.importDate, icon: FileInput, text: t("dossier.history.imported") },
    ...d.owners.flatMap((o) => [
      ...(o.invitedAt
        ? [{ date: o.invitedAt, icon: Send, text: t("dossier.history.invited", { name: ownerName(o) }) }]
        : []),
      ...(o.activatedAt
        ? [{ date: o.activatedAt, icon: KeyRound, text: t("dossier.history.activated", { name: ownerName(o) }) }]
        : []),
    ]),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="flex h-full flex-col">
      <SheetHeader className="gap-3 border-b px-6 py-5 pr-12">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-mono">
            {d.fileNumber}
          </Badge>
          <Badge variant="secondary">{d.legalForm}</Badge>
          <StatusBadge dot tone={stage.tone}>
            {t(`stages.${stage.value}`)}
          </StatusBadge>
        </div>
        <SheetTitle className="text-xl font-semibold">{d.name}</SheetTitle>
        <SheetDescription className="flex items-center gap-1.5">
          <CalendarDays className="size-3.5" /> {t("dossier.importedOn", { date: formatDay(d.importDate) })}
        </SheetDescription>
      </SheetHeader>

      <div className="grid flex-1 content-start gap-8 overflow-y-auto px-6 py-6">
        <SheetSection title={t("dossier.progress")}>
          <Steps steps={steps} />
        </SheetSection>

        <SheetSection
          title={t("dossier.owners", { total: d.owners.length })}
          action={
            toInvite.length > 1 ? (
              <Button size="sm" variant="outline" onClick={() => invite(toInvite.map((o) => o.id))}>
                <Send /> {t("dossier.inviteAll", { total: toInvite.length })}
              </Button>
            ) : undefined
          }
        >
          {d.owners.length === 0 && !adding && (
            <div className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
              {t("dossier.noOwners")}
            </div>
          )}
          <ul className="grid gap-2">
            {d.owners.map((o) => {
              return (
                <li key={o.id} className="flex items-center gap-3 rounded-xl border p-3">
                  <Initials name={ownerName(o)} className="size-9" />
                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium">{ownerName(o)}</span>
                      <StatusBadge dot tone={OWNER_TONE[o.status]}>
                        {t(`ownerStatus.${o.status}`)}
                      </StatusBadge>
                    </span>
                    <span className="text-muted-foreground truncate text-xs">{o.email}</span>
                    <span className="text-muted-foreground text-xs">
                      {o.status === "actif"
                        ? t("dossier.registeredOn", {
                            date: formatDay(o.activatedAt),
                            lastLogin: formatDay(o.lastLogin),
                          })
                        : o.status === "invite"
                          ? t("dossier.invitedOn", { date: formatDay(o.invitedAt) })
                          : t("dossier.notInvited")}
                    </span>
                  </div>
                  {o.status === "non-invite" && (
                    <Button size="sm" onClick={() => invite([o.id])}>
                      <Send /> {t("dossier.invite")}
                    </Button>
                  )}
                  {o.status === "invite" && (
                    <Button size="sm" variant="outline" onClick={() => invite([o.id], true)}>
                      <MailCheck /> {t("dossier.remind")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
          {adding ? (
            <AddOwnerForm
              onCancel={() => setAdding(false)}
              onAdd={(o) => {
                onChange({ ...d, owners: [...d.owners, o] });
                setAdding(false);
                toast.success(t("dossier.ownerAdded"), { description: t("dossier.ownerAddedHint") });
              }}
            />
          ) : (
            <Button variant="ghost" className="justify-self-start" onClick={() => setAdding(true)}>
              <UserPlus /> {t("dossier.addOwner")}
            </Button>
          )}
        </SheetSection>

        <SheetSection title={t("dossier.history.title")}>
          <ol className="relative grid gap-4 border-l pl-5">
            {events.map((e, i) => (
              <li key={i} className="relative">
                <span className="bg-background absolute top-0 -left-[31px] grid size-5 place-items-center rounded-full border">
                  <e.icon className="text-muted-foreground size-3" />
                </span>
                <p className="text-sm">{e.text}</p>
                <p className="text-muted-foreground text-xs tabular-nums">{formatDay(e.date)}</p>
              </li>
            ))}
          </ol>
        </SheetSection>
      </div>
    </div>
  );
}

function AddOwnerForm({ onCancel, onAdd }: { onCancel: () => void; onAdd: (o: Owner) => void }) {
  const { t } = useTranslation(["suivi-ouvertures", "common"]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const emailError = !isValidEmail(email.trim()) ? t("common:validation.email") : undefined;
  const valid = firstName.trim() && lastName.trim() && !emailError;

  return (
    <form
      className="bg-muted/30 grid gap-3 rounded-xl border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (!valid) return;
        onAdd({
          id: `new-${Date.now()}`,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          status: "non-invite",
          invitedAt: "",
          activatedAt: "",
          lastLogin: "",
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="owner-first">{t("dossier.firstName")}</Label>
          <Input
            id="owner-first"
            autoFocus
            value={firstName}
            aria-invalid={submitted && !firstName.trim()}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="owner-last">{t("dossier.lastName")}</Label>
          <Input
            id="owner-last"
            value={lastName}
            aria-invalid={submitted && !lastName.trim()}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="owner-email">{t("dossier.email")}</Label>
        <Input
          id="owner-email"
          type="email"
          value={email}
          aria-invalid={submitted && Boolean(emailError)}
          onChange={(e) => setEmail(e.target.value)}
        />
        {submitted && emailError && <p className="text-destructive text-xs">{emailError}</p>}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("common:actions.cancel")}
        </Button>
        <Button type="submit">{t("common:actions.add")}</Button>
      </div>
    </form>
  );
}
