"use client";

import { CircleDot, Eye, KeyRound, LockOpen, Pencil, Send, UserCog, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Empty,
  EmptyState,
  FilterBar,
  SearchField,
  type Sort,
  SortableHead,
  sortRows,
  TablePagination,
  usePagination,
} from "@casier/ui/components/data-table";
import { today } from "@casier/core/dates";
import { foldText } from "@casier/core/text";
import { isValidEmail } from "@casier/core/validation";
import { FacetFilter } from "@casier/ui/components/filters";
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
import { Label } from "@casier/ui/components/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@casier/ui/components/table";
import { EditSheet, SelectField, TextField } from "@casier/ui/custom/edit-sheet";
import { IconAction } from "@casier/ui/custom/icon-action";
import { StatusBadge, type StatusTone } from "@casier/ui/custom/status-badge";
import {
  canReopen,
  type Collaborator,
  COLLABORATOR_STATUSES,
  type CollaboratorStatus,
  nextMatricule,
} from "../domain/admin";
import { intlLocale } from "@casier/core/i18n";
import { type Role, ROLES, isStaff } from "@casier/core/roles";
import { compactPermissions, defaultPermissions, expandPermissions, type Permission } from "@casier/core/services";
import { setGrants, useGrants } from "@casier/account/lib/access-store";
import { useCurrentAccount } from "@casier/account/lib/profile-store";
import { type AccessDraft, normalizeAccess } from "../domain/access";
import { ServicesAccess } from "./services-access";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

type Key = "matricule" | "name" | "role" | "status" | "entryDate" | "exitDate";

const NO_ROLE = "aucun";

const STATUS_TONE: Record<CollaboratorStatus, StatusTone> = {
  actif: "success",
  invitation: "warning",
  inactif: "neutral",
};
const fullName = (c: Pick<Collaborator, "firstName" | "lastName">) => `${c.firstName} ${c.lastName.toUpperCase()}`;

/** Brouillon du panneau d'ajout ou de modification ; les droits par service restent à part (`access`). */
type Draft = {
  id: string;
  demo: boolean;
  matricule: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: CollaboratorStatus;
  entryDate: string;
  exitDate: string;
};
type DraftErrors = Partial<Record<"firstName" | "lastName" | "email" | "exitDate", string>>;

export function CollaboratorsPanel({
  collaborators,
  onChange,
}: {
  collaborators: Collaborator[];
  onChange: (list: Collaborator[]) => void;
}) {
  const { t } = useTranslation(["administration", "common"]);
  const locale = useLocale();
  const formatDay = (d: string) => (d ? new Date(`${d}T00:00`).toLocaleDateString(intlLocale(locale)) : "");
  const roleName = (r: Role) => t(`common:roles.${r}`);
  const [query, setQuery] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [enteredSince, setEnteredSince] = useState("");
  const [sort, setSort] = useState<Sort<Key>>({ key: "matricule", dir: "asc" });
  const grants = useGrants();
  const [invitation, setInvitation] = useState<Collaborator | null>(null);
  // Ajout d'un utilisateur et réouverture d'un compte : réservés au cabinet (collaborateur ou mainteneur).
  const me = useCurrentAccount();
  const canManage = isStaff(me.role);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [access, setAccess] = useState<AccessDraft>({ custom: false, permissions: defaultPermissions(null) });
  const [errors, setErrors] = useState<DraftErrors>({});
  const isNew = draft ? !collaborators.some((c) => c.id === draft.id) : false;
  const roleValue = draft && draft.role !== NO_ROLE ? (draft.role as Role) : null;
  const roleItems = [
    { value: NO_ROLE, label: t("users.noRole") },
    ...ROLES.map((r) => ({ value: r.value, label: t(`common:roles.${r.value}`) })),
  ];

  const q = foldText(query.trim());
  const filtered = collaborators.filter(
    (c) =>
      (!q || foldText(`${c.matricule} ${c.firstName} ${c.lastName} ${c.email}`).includes(q)) &&
      (!roles.length || roles.includes(c.role ?? NO_ROLE)) &&
      (!statuses.length || statuses.includes(c.status)) &&
      (!enteredSince || (c.entryDate && c.entryDate >= enteredSince)),
  );
  const pagination = usePagination(
    sortRows(filtered, sort, (c, k) =>
      k === "name"
        ? `${c.lastName} ${c.firstName}`
        : k === "role"
          ? c.role
            ? roleName(c.role)
            : ""
          : k === "status"
            ? t(`users.statuses.${c.status}`)
            : c[k],
    ),
  );
  const hasFilters = Boolean(q || roles.length || statuses.length || enteredSince);
  const resetFilters = () => {
    setQuery("");
    setRoles([]);
    setStatuses([]);
    setEnteredSince("");
    pagination.resetPage();
  };
  const filter =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      pagination.resetPage();
    };

  const replace = (c: Collaborator) => onChange(collaborators.map((x) => (x.id === c.id ? c : x)));
  const reopen = (c: Collaborator) => {
    replace({ ...c, status: "actif", exitDate: "" });
    toast.success(t("users.reopen.reopened"), { description: fullName(c) });
  };

  const startCreate = () => {
    setErrors({});
    setAccess({ custom: false, permissions: defaultPermissions(null) });
    setDraft({
      id: crypto.randomUUID(),
      demo: false,
      matricule: nextMatricule(collaborators),
      firstName: "",
      lastName: "",
      email: "",
      role: NO_ROLE,
      // Nouvel utilisateur : invitation à accepter, comme à l'écran de suivi des ouvertures.
      status: "invitation",
      entryDate: today(),
      exitDate: "",
    });
  };
  const startEdit = (c: Collaborator) => {
    setErrors({});
    const granted = grants[c.id];
    setAccess(
      granted ? { custom: true, permissions: granted } : { custom: false, permissions: defaultPermissions(c.role) },
    );
    setDraft({
      id: c.id,
      demo: Boolean(c.demo),
      matricule: c.matricule,
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email,
      role: c.role ?? NO_ROLE,
      status: c.status,
      entryDate: c.entryDate,
      exitDate: c.exitDate,
    });
  };
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  const head = (label: string, column: Key, className?: string) => (
    <SortableHead label={label} column={column} sort={sort} onSort={filter(setSort)} className={className} />
  );

  return (
    <div className="grid content-start gap-4">
      {canManage && (
        <div className="flex justify-end">
          <Button onClick={startCreate}>
            <UserPlus /> {t("users.add.action")}
          </Button>
        </div>
      )}

      <FilterBar count={t("users.count", { count: filtered.length })}>
        <SearchField value={query} onChange={filter(setQuery)} placeholder={t("users.search")} />
        <FacetFilter
          icon={UserCog}
          label={t("users.role")}
          options={[
            ...ROLES.map((r) => ({ value: r.value, label: roleName(r.value) })),
            {
              value: NO_ROLE,
              label: t("users.noRole"),
            },
          ].map((r) => ({
            ...r,
            count: collaborators.filter((c) => (c.role ?? NO_ROLE) === r.value).length,
          }))}
          selected={roles}
          onChange={filter(setRoles)}
        />
        <FacetFilter
          icon={CircleDot}
          label={t("users.status")}
          options={COLLABORATOR_STATUSES.map((s) => ({
            value: s,
            label: t(`users.statuses.${s}`),
            count: collaborators.filter((c) => c.status === s).length,
          }))}
          selected={statuses}
          onChange={filter(setStatuses)}
        />
        <div className="flex items-center gap-1">
          <Label htmlFor="entered-since" className="text-muted-foreground text-sm font-normal whitespace-nowrap">
            {t("users.enteredSince")}
          </Label>
          <Input
            id="entered-since"
            type="date"
            value={enteredSince}
            onChange={(e) => filter(setEnteredSince)(e.target.value)}
            className={cn("h-9 w-40", !enteredSince && "text-muted-foreground")}
          />
          {enteredSince && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("users.clearDate")}
              onClick={() => setEnteredSince("")}
            >
              <X />
            </Button>
          )}
        </div>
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
                {head(t("users.matricule"), "matricule", "w-32 pl-4")}
                {head(t("columns.name"), "name")}
                {head(t("users.role"), "role", "w-40")}
                {head(t("users.status"), "status", "w-52")}
                <TableHead className="hidden w-40 lg:table-cell">{t("users.access")}</TableHead>
                {head(t("users.entryDate"), "entryDate", "hidden w-36 md:table-cell")}
                {head(t("users.exitDate"), "exitDate", "hidden w-36 md:table-cell")}
                <TableHead className="w-28 pr-4">
                  <span className="sr-only">{t("columns.actions")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="pl-4 font-mono text-xs tabular-nums">{c.matricule}</TableCell>
                  <TableCell>
                    <div className="grid min-w-0">
                      <span className="truncate font-medium">{fullName(c)}</span>
                      <span className="text-muted-foreground truncate text-xs">{c.email}</span>
                    </div>
                  </TableCell>
                  <TableCell>{c.role ? roleName(c.role) : <Empty />}</TableCell>
                  <TableCell>
                    <StatusBadge dot tone={STATUS_TONE[c.status]}>
                      {t(`users.statuses.${c.status}`)}
                    </StatusBadge>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <AccessSummary role={c.role} granted={grants[c.id]} />
                  </TableCell>
                  <TableCell className="hidden tabular-nums md:table-cell">
                    {c.entryDate ? formatDay(c.entryDate) : <Empty />}
                  </TableCell>
                  <TableCell className="hidden tabular-nums md:table-cell">
                    {c.exitDate ? formatDay(c.exitDate) : <Empty />}
                  </TableCell>
                  <TableCell className="pr-4">
                    <div className="flex justify-end gap-1">
                      {c.status === "invitation" ? (
                        <IconAction label={t("users.viewInvitation")} onClick={() => setInvitation(c)}>
                          <Eye />
                        </IconAction>
                      ) : (
                        <>
                          {canManage && canReopen(c) && (
                            <IconAction label={t("users.reopen.action")} onClick={() => reopen(c)}>
                              <LockOpen />
                            </IconAction>
                          )}
                          <IconAction
                            label={t("users.resetPassword")}
                            onClick={() =>
                              toast.success(t("users.resetSent"), {
                                description: t("users.simulated", { email: c.email }),
                              })
                            }
                          >
                            <KeyRound />
                          </IconAction>
                          <IconAction label={t("common:actions.edit")} onClick={() => startEdit(c)}>
                            <Pencil />
                          </IconAction>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination pagination={pagination} itemLabel={t("tabs.utilisateurs")} />
        </div>
      ) : (
        <EmptyState title={t("users.empty")} onReset={hasFilters ? resetFilters : undefined} />
      )}

      <EditSheet
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={isNew ? t("users.add.title") : t("users.edit.title")}
        description={!isNew && draft ? `${fullName(draft)} · ${draft.email}` : undefined}
        submitLabel={isNew ? t("common:actions.add") : undefined}
        onSubmit={() => {
          if (!draft) return;
          const e: DraftErrors = {};
          if (isNew) {
            if (!draft.firstName.trim()) e.firstName = t("common:validation.required");
            if (!draft.lastName.trim()) e.lastName = t("common:validation.required");
            if (!draft.email.trim()) e.email = t("common:validation.required");
            else if (!isValidEmail(draft.email.trim())) e.email = t("common:validation.email");
          }
          if (draft.entryDate && draft.exitDate && draft.exitDate < draft.entryDate) {
            e.exitDate = t("users.edit.invalidDates");
          }
          if (Object.values(e).some(Boolean)) {
            setErrors(e);
            return false;
          }
          // Une date de sortie atteinte rend l'utilisateur inactif ; la retirer le réactive.
          let status = draft.status;
          if (draft.exitDate && draft.exitDate <= today()) status = "inactif";
          else if (status === "inactif") status = "actif";
          setGrants(draft.id, normalizeAccess(access, roleValue));
          const collaborator: Collaborator = {
            id: draft.id,
            demo: draft.demo || undefined,
            matricule: draft.matricule,
            firstName: draft.firstName.trim(),
            lastName: draft.lastName.trim(),
            email: draft.email.trim(),
            role: roleValue,
            status,
            entryDate: draft.entryDate,
            exitDate: draft.exitDate,
          };
          onChange(
            isNew
              ? [...collaborators, collaborator]
              : collaborators.map((c) => (c.id === collaborator.id ? collaborator : c)),
          );
          toast.success(isNew ? t("users.add.created") : t("users.updated"), { description: fullName(collaborator) });
        }}
      >
        {draft && (
          <>
            {isNew && (
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  label={t("users.add.firstName")}
                  required
                  value={draft.firstName}
                  error={errors.firstName}
                  onChange={(e) => {
                    set("firstName", e.target.value);
                    setErrors((x) => ({ ...x, firstName: undefined }));
                  }}
                />
                <TextField
                  label={t("users.add.lastName")}
                  required
                  value={draft.lastName}
                  error={errors.lastName}
                  onChange={(e) => {
                    set("lastName", e.target.value);
                    setErrors((x) => ({ ...x, lastName: undefined }));
                  }}
                />
              </div>
            )}
            {isNew && (
              <TextField
                label={t("users.add.email")}
                required
                type="email"
                value={draft.email}
                error={errors.email}
                onChange={(e) => {
                  set("email", e.target.value);
                  setErrors((x) => ({ ...x, email: undefined }));
                }}
              />
            )}
            <SelectField
              label={t("users.role")}
              value={draft.role}
              options={roleItems}
              onChange={(v) => set("role", v)}
              disabled={draft.demo}
              hint={draft.demo ? t("users.edit.demoRole") : undefined}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label={t("users.entryDate")}
                type="date"
                value={draft.entryDate}
                onChange={(e) => set("entryDate", e.target.value)}
              />
              <TextField
                label={t("users.exitDate")}
                type="date"
                value={draft.exitDate}
                error={errors.exitDate}
                onChange={(e) => {
                  set("exitDate", e.target.value);
                  setErrors((x) => ({ ...x, exitDate: undefined }));
                }}
              />
            </div>
            {
              // Gérer les droits d'accès (à l'ajout comme à la modification) : réservé au cabinet.
              canManage && (
                <ServicesAccess
                  role={roleValue}
                  draft={access}
                  onChange={setAccess}
                  locked={
                    // On ne se retire pas soi-même l'accès à l'administration.
                    !isNew && draft.id === me.id ? [{ id: "administration", reason: t("users.edit.ownAccess") }] : []
                  }
                />
              )
            }
          </>
        )}
      </EditSheet>

      <Dialog open={invitation !== null} onOpenChange={(o) => !o && setInvitation(null)}>
        <DialogContent className="sm:max-w-md">
          {invitation && (
            <>
              <DialogHeader>
                <DialogTitle>{t("users.invitation.title")}</DialogTitle>
                <DialogDescription>
                  {t("users.invitation.description", { name: fullName(invitation) })}
                </DialogDescription>
              </DialogHeader>
              <dl className="bg-muted/40 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border p-4 text-sm">
                <dt className="text-muted-foreground">{t("users.matricule")}</dt>
                <dd className="text-right font-mono">{invitation.matricule}</dd>
                <dt className="text-muted-foreground">{t("columns.email")}</dt>
                <dd className="truncate text-right">{invitation.email}</dd>
                <dt className="text-muted-foreground">{t("users.role")}</dt>
                <dd className="text-right">{invitation.role ? roleName(invitation.role) : "—"}</dd>
              </dl>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    onChange(collaborators.filter((x) => x.id !== invitation.id));
                    toast.success(t("users.invitation.cancelled"), { description: fullName(invitation) });
                    setInvitation(null);
                  }}
                >
                  {t("users.invitation.cancel")}
                </Button>
                <Button
                  onClick={() => {
                    toast.success(t("users.invitation.resent"), {
                      description: t("users.simulated", { email: invitation.email }),
                    });
                    setInvitation(null);
                  }}
                >
                  <Send /> {t("users.invitation.resend")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Résumé des droits d'un utilisateur : ceux du rôle, ou personnalisés (permissions façon Laravel). */
function AccessSummary({ role, granted }: { role: Role | null; granted?: Permission[] }) {
  const { t } = useTranslation("administration");
  if (!role) return <Empty />;
  if (!granted) return <span className="text-muted-foreground text-sm">{t("users.accessSummary.byRole")}</span>;
  const compact = compactPermissions(expandPermissions(granted, role), role);
  const label =
    compact[0] === "*"
      ? "*"
      : compact.length === 0
        ? t("users.accessSummary.none")
        : t("users.accessSummary.permissions", { count: compact.length });
  return (
    <span
      title={compact.join(", ") || t("users.accessSummary.none")}
      className="rounded-full bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-700 tabular-nums dark:text-sky-300"
    >
      {t("users.accessSummary.custom", { label })}
    </span>
  );
}
