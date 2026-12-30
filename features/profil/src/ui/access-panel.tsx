"use client";

import { BadgeCheck, Check, Lock, Pencil, RotateCcw, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { setGrants, useGrants, useServices } from "@casier/account/lib/access-store";
import { type Profile, useCurrentAccount } from "@casier/account/lib/profile-store";
import { intlLocale } from "@casier/core/i18n";
import { isStaff, type Role, roleLabel } from "@casier/core/roles";
import {
  type Action,
  type ActionMap,
  actionsFor,
  compactPermissions,
  defaultPermissions,
  expandPermissions,
  isGrantable,
  isRoleSpecific,
  primaryAction,
  type Service,
  type ServiceId,
  SERVICES,
} from "@casier/core/services";
import { foldText } from "@casier/core/text";
import { Button } from "@casier/ui/components/button";
import { Switch } from "@casier/ui/components/switch";
import { StatusBadge, type StatusTone } from "@casier/ui/custom/status-badge";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

type AccessLevel = "full" | "partial" | "none";

const LEVEL_RANK: Record<AccessLevel, number> = { full: 0, partial: 1, none: 2 };
const LEVEL_TONE: Record<AccessLevel, StatusTone> = { full: "success", partial: "warning", none: "neutral" };

/** Onglet « Mes accès » : grille des services et droits du compte actif, en pleine largeur. Mode édition réservé au cabinet. */
export function AccessPanel({ profile }: { profile: Profile }) {
  const { t } = useTranslation(["profil", "common"]);
  const locale = useLocale();
  const { can } = useServices();
  const account = useCurrentAccount();
  const grants = useGrants();
  const canEdit = isStaff(profile.role);

  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ActionMap>({});

  const isLocked = (id: ServiceId) => id === "administration";

  const currentMap = (): ActionMap =>
    expandPermissions(grants[account.id] ?? defaultPermissions(profile.role), profile.role);

  const startEdit = () => {
    setDraft(currentMap());
    setEditing(true);
  };
  const cancelEdit = () => setEditing(false);
  const resetToRole = () => setDraft(expandPermissions(defaultPermissions(profile.role), profile.role));

  const saveEdit = () => {
    const next = compactPermissions(draft, profile.role);
    const roleDefault = compactPermissions(
      expandPermissions(defaultPermissions(profile.role), profile.role),
      profile.role,
    );
    const isDefault = next.length === roleDefault.length && next.every((p, i) => p === roleDefault[i]);
    setGrants(account.id, isDefault ? null : next);
    setEditing(false);
    toast.success(t("access.saved"));
  };

  const setServiceActions = (id: ServiceId, actions: Action[]) => {
    if (isLocked(id)) return;
    const primary = primaryAction(id);
    // Sans l'action principale, le service n'est pas accessible : les autres actions n'ont pas de sens.
    const next = actions.length && !actions.includes(primary) ? [primary, ...actions] : actions;
    setDraft((prev) => ({ ...prev, [id]: next }));
  };

  const toggleServiceAction = (id: ServiceId, action: Action) => {
    if (isLocked(id)) return;
    const current = draft[id] ?? [];
    if (current.includes(action)) {
      // Retirer l'action principale retire l'accès au service.
      setServiceActions(id, action === primaryAction(id) ? [] : current.filter((a) => a !== action));
    } else {
      setServiceActions(id, [...current, action]);
    }
  };

  const grantedOf = (id: ServiceId): Action[] =>
    editing ? (draft[id] ?? []) : actionsFor(id, profile.role).filter((a) => can(id, a));

  const accessLevel = (id: ServiceId): AccessLevel => {
    const actions = actionsFor(id, profile.role);
    const granted = grantedOf(id);
    if (granted.length === 0) return "none";
    return actions.every((a) => granted.includes(a)) ? "full" : "partial";
  };

  const savedLevel = (id: ServiceId): AccessLevel => {
    if (!can(id)) return "none";
    return actionsFor(id, profile.role).every((a) => can(id, a)) ? "full" : "partial";
  };

  const serviceName = (id: ServiceId) => t(`common:services.${id}`);
  // Trié selon les droits enregistrés pour éviter que les cartes ne sautent pendant l'édition.
  const myServices = SERVICES.filter((s) => isGrantable(s.id, profile.role)).sort(
    (a, b) =>
      LEVEL_RANK[savedLevel(a.id)] - LEVEL_RANK[savedLevel(b.id)] ||
      serviceName(a.id).localeCompare(serviceName(b.id), intlLocale(locale), { sensitivity: "base" }),
  );

  const q = foldText(query.trim());
  const filtered = myServices.filter((s) => {
    if (!q) return true;
    const actionsText = actionsFor(s.id, profile.role)
      .map((a) => t(`common:permissions.${a}`))
      .join(" ");
    return foldText(`${serviceName(s.id)} ${s.id} ${actionsText}`).includes(q);
  });

  const accessGroups = [
    { id: "common", services: filtered.filter((s) => !isRoleSpecific(s.id)) },
    { id: "role", services: filtered.filter((s) => isRoleSpecific(s.id)) },
  ] as const satisfies { id: string; services: Service[] }[];

  return (
    <section className="bg-card grid min-w-0 gap-5 rounded-2xl border p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold tracking-tight">{t("summary.access")}</h2>
          <p className="text-muted-foreground mt-0.5 text-sm">
            {editing ? t("access.editDescription") : t("access.description")}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
          <label className="bg-muted/60 focus-within:ring-ring/50 flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border px-3 focus-within:ring-[3px] sm:w-64 sm:flex-none">
            <Search className="text-muted-foreground size-4 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("access.search")}
              aria-label={t("access.searchLabel")}
              className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>

          {canEdit &&
            (editing ? (
              <>
                <Button variant="ghost" size="sm" className="h-9" onClick={resetToRole}>
                  <RotateCcw /> {t("access.roleRights")}
                </Button>
                <Button variant="outline" size="sm" className="h-9" onClick={cancelEdit}>
                  {t("common:actions.cancel")}
                </Button>
                <Button size="sm" className="h-9" onClick={saveEdit}>
                  <Check /> {t("common:actions.save")}
                </Button>
              </>
            ) : (
              <Button variant="outline" size="sm" className="h-9" onClick={startEdit}>
                <Pencil /> {t("common:actions.edit")}
              </Button>
            ))}
        </div>
      </header>

      {filtered.length === 0 ? (
        <p className="text-muted-foreground rounded-xl border border-dashed py-10 text-center text-sm">
          {t("access.noMatch", { query: query.trim() })}
        </p>
      ) : (
        <div className="grid gap-6">
          {accessGroups
            .filter((g) => g.services.length > 0)
            .map((group) => (
              <div key={group.id} className="grid gap-3">
                <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  {t(`summary.accessGroups.${group.id}`, { role: roleLabel(profile.role, locale) })}
                </h3>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {group.services.map((s) => (
                    <ServiceAccessCard
                      key={s.id}
                      service={s.id}
                      role={profile.role}
                      level={accessLevel(s.id)}
                      granted={grantedOf(s.id)}
                      editing={editing}
                      locked={editing && isLocked(s.id)}
                      onToggleService={(on) => setServiceActions(s.id, on ? actionsFor(s.id, profile.role) : [])}
                      onToggleAction={(action) => toggleServiceAction(s.id, action)}
                    />
                  ))}
                </ul>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}

/** Carte d'un service et, s'il en propose plusieurs, de ses droits en pastilles (lecture seule ou éditables). */
function ServiceAccessCard({
  service,
  role,
  level,
  granted,
  editing,
  locked,
  onToggleService,
  onToggleAction,
}: {
  service: ServiceId;
  role: Role;
  level: AccessLevel;
  granted: Action[];
  editing: boolean;
  locked: boolean;
  onToggleService: (on: boolean) => void;
  onToggleAction: (action: Action) => void;
}) {
  const { t } = useTranslation(["profil", "common"]);
  const on = level !== "none";
  const actions = actionsFor(service, role);
  const switchId = `profile-access-${service}`;

  return (
    <li
      className={cn(
        "bg-background grid min-w-0 content-start gap-3 rounded-xl border p-4 transition-colors",
        !on && !editing && "opacity-70",
        locked && "border-dashed",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn("grid size-9 shrink-0 place-items-center rounded-xl", {
            "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400": on,
            "bg-muted text-muted-foreground": !on,
          })}
        >
          {on ? <BadgeCheck className="size-4" /> : <Lock className="size-4" />}
        </span>
        <div className="grid min-w-0 flex-1 gap-1">
          {editing ? (
            <label htmlFor={switchId} className="cursor-pointer truncate text-sm font-medium">
              {t(`common:services.${service}`)}
            </label>
          ) : (
            <span className="truncate text-sm font-medium">{t(`common:services.${service}`)}</span>
          )}
          {locked ? (
            <span className="text-muted-foreground flex items-center gap-1 text-xs">
              <Lock className="size-3 shrink-0" /> {t("access.ownAdminLock")}
            </span>
          ) : (
            <StatusBadge tone={LEVEL_TONE[level]} className="w-fit">
              {t(`access.levels.${level}`)}
            </StatusBadge>
          )}
        </div>
        {editing && (
          <Switch
            id={switchId}
            size="sm"
            checked={on}
            disabled={locked}
            onCheckedChange={onToggleService}
            aria-label={t(`common:services.${service}`)}
          />
        )}
      </div>

      {actions.length > 1 && (
        <ul
          className="flex flex-wrap gap-1.5 border-t pt-3"
          aria-label={t("summary.rightsOf", { service: t(`common:services.${service}`) })}
        >
          {actions.map((a) => {
            const yes = granted.includes(a);
            const label = t(`common:permissions.${a}`);
            if (editing) {
              return (
                <li key={a}>
                  <button
                    type="button"
                    aria-pressed={yes}
                    disabled={locked}
                    title={`${service}.${a}`}
                    onClick={() => onToggleAction(a)}
                    className={cn(
                      "flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-60",
                      {
                        "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300": yes,
                        "text-muted-foreground hover:border-foreground/30 border border-dashed": !yes,
                      },
                    )}
                  >
                    {yes ? <Check className="size-3" /> : <Lock className="size-3" />}
                    {label}
                  </button>
                </li>
              );
            }
            return (
              <li
                key={a}
                title={`${service}.${a}`}
                aria-label={yes ? label : t("summary.rightDenied", { right: label })}
                className={cn("flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium", {
                  "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300": yes,
                  "text-muted-foreground border border-dashed line-through decoration-1": !yes,
                })}
              >
                {yes ? <Check className="size-3" /> : <Lock className="size-3" />}
                {label}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}
