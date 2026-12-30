"use client";

import { ArrowUpRight, Info, Mail, Pencil, Phone, Plus, Send, Trash2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { pickCompany } from "@casier/account/lib/current-company";
import { COMPANIES, companyById } from "@casier/core/companies";
import { formatRelative } from "@casier/core/dates";
import { isValidEmail } from "@casier/core/validation";
import { Button } from "@casier/ui/components/button";
import { Card } from "@casier/ui/components/card";
import { Checkbox } from "@casier/ui/components/checkbox";
import { Initials } from "@casier/ui/components/initials";
import { EditSheet, TextField } from "@casier/ui/custom/edit-sheet";
import { Segmented } from "@casier/ui/custom/segmented";
import { StatusBadge } from "@casier/ui/custom/status-badge";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { OWNER_ROLES, type Owner } from "../domain/company";
import { isPhone } from "../domain/validation";
import { Note } from "./parts";

/** « Hier, 14:30 » → « hier, 14:30 » (sans toucher au reste, ex. « PM »). */
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const EMPTY: Owner = {
  id: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  role: "associe",
  active: false,
  companies: [],
  lastUpdateRequest: null,
};

type Errors = Partial<Record<"firstName" | "lastName" | "email" | "phone", string>>;

/** Propriétaires du coffre (associés et gérants) : cartes, puis fiche dans un panneau latéral. */
export function OwnersTab({
  owners,
  companyId,
  canEdit,
  canCreate,
  canDelete,
  onChange,
}: {
  owners: Owner[];
  companyId: string;
  canEdit: boolean;
  canCreate: boolean;
  canDelete: boolean;
  onChange: (owners: Owner[]) => void;
}) {
  const { t } = useTranslation(["parametres-entreprise", "common"]);
  const locale = useLocale();
  const router = useRouter();
  const roles = OWNER_ROLES.map((value) => ({ value, label: t(`owners.roles.${value}`) }));
  const [editing, setEditing] = useState<Owner | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const isNew = editing ? !owners.some((o) => o.id === editing.id) : false;

  const open = (owner: Owner) => {
    setErrors({});
    setEditing(owner);
  };
  const set = <K extends keyof Owner>(key: K, value: Owner[K]) => {
    setEditing((o) => (o ? { ...o, [key]: value } : o));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const requestUpdate = (o: Owner) => {
    onChange(owners.map((x) => (x.id === o.id ? { ...x, lastUpdateRequest: new Date().toISOString() } : x)));
    toast.success(t("owners.requestSent"), {
      description: t("owners.requestSentDescription", { name: `${o.firstName} ${o.lastName}` }),
    });
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <Note icon={Info} className="max-w-2xl">
          {t("owners.note")}
        </Note>
        {canCreate && (
          <Button onClick={() => open({ ...EMPTY, id: crypto.randomUUID(), companies: [companyId] })}>
            <UserPlus /> {t("owners.add")}
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {owners.map((o) => {
          const name = `${o.firstName} ${o.lastName}`.trim();
          const others = o.companies.filter((c) => c !== companyId);
          return (
            <Card key={o.id} className="gap-4 px-5 py-5">
              <div className="flex items-start gap-3">
                <Initials name={name} className="size-12 text-base ring-0" />
                <div className="grid min-w-0 flex-1 gap-1">
                  <p className="truncate font-semibold">{name}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge tone="neutral" className="text-foreground">
                      {t(`owners.roles.${o.role}`)}
                    </StatusBadge>
                    <StatusBadge dot tone={o.active ? "success" : "warning"}>
                      {o.active ? t("owners.active") : t("owners.invited")}
                    </StatusBadge>
                  </div>
                </div>
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("owners.editName", { name })}
                    onClick={() => open(o)}
                  >
                    <Pencil />
                  </Button>
                )}
              </div>

              <ul className="grid gap-1.5 text-sm">
                <li className="flex min-w-0 items-center gap-2">
                  <Mail className="text-muted-foreground size-4 shrink-0" />
                  <a href={`mailto:${o.email}`} className="truncate hover:underline">
                    {o.email}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="text-muted-foreground size-4 shrink-0" />
                  {o.phone ? <a href={`tel:${o.phone.replace(/\s/g, "")}`}>{o.phone}</a> : "—"}
                </li>
              </ul>

              {others.length > 0 && (
                <div className="grid gap-1.5">
                  <p className="text-muted-foreground text-xs">{t("owners.alsoOwner")}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {others.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          pickCompany(c);
                          router.push("/");
                        }}
                        className="hover:bg-muted inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs"
                        title={t("owners.openFolder")}
                      >
                        {companyById(c)?.name ?? c}
                        <ArrowUpRight className="size-3" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                <span className="text-muted-foreground text-xs">
                  {o.lastUpdateRequest
                    ? t("owners.updateRequested", {
                        when: lowerFirst(formatRelative(o.lastUpdateRequest, new Date(), locale)),
                      })
                    : ""}
                </span>
                {canEdit && (
                  <Button variant="outline" size="sm" onClick={() => requestUpdate(o)}>
                    <Send /> {t("owners.requestUpdate")}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
        {canCreate && (
          <button
            type="button"
            onClick={() => open({ ...EMPTY, id: crypto.randomUUID(), companies: [companyId] })}
            className="text-muted-foreground hover:text-foreground hover:border-foreground/30 grid min-h-52 place-content-center justify-items-center gap-2 rounded-xl border-2 border-dashed p-6 text-sm transition-colors"
          >
            <span className="bg-muted grid size-10 place-items-center rounded-full">
              <Plus className="size-5" />
            </span>
            {t("owners.add")}
          </button>
        )}
      </div>

      <EditSheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={isNew ? t("owners.add") : t("owners.editTitle")}
        description={isNew ? t("owners.addDescription") : t("owners.editDescription")}
        submitLabel={isNew ? t("owners.sendInvitation") : undefined}
        footerStart={
          editing && !isNew && canDelete && owners.length > 1 ? (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive"
              onClick={() => {
                const removed = editing;
                onChange(owners.filter((o) => o.id !== removed.id));
                setEditing(null);
                toast.success(t("owners.removed", { name: `${removed.firstName} ${removed.lastName}` }), {
                  action: { label: t("common:actions.cancel"), onClick: () => onChange(owners) },
                });
              }}
            >
              <Trash2 /> {t("common:actions.remove")}
            </Button>
          ) : null
        }
        onSubmit={() => {
          if (!editing) return;
          const e: Errors = {};
          if (!editing.firstName.trim()) e.firstName = t("owners.errors.firstName");
          if (!editing.lastName.trim()) e.lastName = t("owners.errors.lastName");
          if (!isValidEmail(editing.email.trim())) e.email = t("owners.errors.email");
          else if (
            owners.some((o) => o.id !== editing.id && o.email.toLowerCase() === editing.email.trim().toLowerCase())
          )
            e.email = t("owners.errors.duplicate");
          if (editing.phone.trim() && !isPhone(editing.phone)) e.phone = t("owners.errors.phone");
          if (Object.values(e).some(Boolean)) {
            setErrors(e);
            return false;
          }
          const saved = { ...editing, email: editing.email.trim() };
          onChange(isNew ? [...owners, saved] : owners.map((o) => (o.id === saved.id ? saved : o)));
          toast.success(isNew ? t("owners.invitationSent") : t("owners.updated"), {
            description: isNew ? t("owners.invitationSentDescription", { email: saved.email }) : undefined,
          });
        }}
      >
        {editing && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={t("owners.firstName")}
                required
                value={editing.firstName}
                error={errors.firstName}
                onChange={(e) => set("firstName", e.target.value)}
              />
              <TextField
                label={t("owners.lastName")}
                required
                value={editing.lastName}
                error={errors.lastName}
                onChange={(e) => set("lastName", e.target.value)}
              />
            </div>
            <TextField
              label={t("fields.email")}
              required
              type="email"
              value={editing.email}
              error={errors.email}
              onChange={(e) => set("email", e.target.value)}
            />
            <TextField
              label={t("fields.phone")}
              type="tel"
              value={editing.phone}
              error={errors.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
            <div className="grid gap-2">
              <span className="text-sm font-medium">{t("owners.role")}</span>
              <Segmented
                label={t("owners.role")}
                value={editing.role}
                options={roles}
                onChange={(v) => set("role", v)}
              />
            </div>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">{t("owners.folders")}</legend>
              <div className="grid gap-1 rounded-lg border p-2">
                {COMPANIES.map((c) => {
                  const current = c.id === companyId;
                  return (
                    <label
                      key={c.id}
                      className={cn(
                        "hover:bg-muted flex items-center gap-3 rounded-md px-2 py-1.5 text-sm",
                        current && "opacity-80",
                      )}
                    >
                      <Checkbox
                        checked={editing.companies.includes(c.id)}
                        disabled={current}
                        onCheckedChange={(on) =>
                          set(
                            "companies",
                            on ? [...editing.companies, c.id] : editing.companies.filter((x) => x !== c.id),
                          )
                        }
                      />
                      <span className="flex-1">{c.name}</span>
                      {current && <span className="text-muted-foreground text-xs">{t("owners.currentFolder")}</span>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </>
        )}
      </EditSheet>
    </div>
  );
}
