"use client";

import { Pencil, Plus, RotateCcw, Trash2, Wand2, X } from "lucide-react";
import type * as React from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useServices } from "@casier/account/lib/access-store";
import { isValidEmail } from "@casier/core/validation";
import { Button } from "@casier/ui/components/button";
import { Card } from "@casier/ui/components/card";
import { Checkbox } from "@casier/ui/components/checkbox";
import { ChoiceCards } from "@casier/ui/custom/choice-cards";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@casier/ui/components/dialog";
import { Input } from "@casier/ui/components/input";
import { Label as FieldLabel } from "@casier/ui/components/label";
import { Popover, PopoverContent, PopoverTrigger } from "@casier/ui/components/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Switch } from "@casier/ui/components/switch";
import { Textarea } from "@casier/ui/components/textarea";
import { useActiveSection } from "@casier/ui/hooks/use-active-section";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useEmailSettings } from "../application/use-email-settings";
import { useEmails } from "../application/use-emails";
import { LABEL_HUES } from "../domain/email";
import {
  DEFAULT_SETTINGS,
  type Density,
  describeRule,
  type ReadingPane,
  type Rule,
  RULE_FIELDS,
  ruleMatches,
} from "../domain/settings";
import { LabelDot } from "./label-chip";

/** Sections, dans l'ordre (ancres `#email-<id>`, titres traduits `settings.sections.<id>`). */
const SETTINGS_SECTIONS = ["affichage", "regles", "libelles", "expediteurs", "signature", "absence"] as const;
const SECTION_IDS = SETTINGS_SECTIONS.map((id) => `email-${id}`);

function Section({
  id,
  description,
  action,
  children,
}: {
  id: (typeof SETTINGS_SECTIONS)[number];
  description: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useTranslation(["email", "common"]);
  return (
    <Card id={`email-${id}`} className="scroll-mt-20 gap-4 px-5 py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 className="font-semibold">{t(`settings.sections.${id}`)}</h2>
          <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

/* ---------- affichage ---------- */

function PaneSketch({ pane }: { pane: ReadingPane }) {
  return (
    <div className="bg-muted/50 flex h-20 gap-1.5 rounded-lg p-2" aria-hidden>
      <span className="bg-muted-foreground/20 w-5 rounded" />
      <span className={cn("grid content-start gap-1", { "w-2/5": pane === "right", "flex-1": pane !== "right" })}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("h-3 rounded", { "bg-primary/50": i === 1, "bg-muted-foreground/25": i !== 1 })}
          />
        ))}
      </span>
      {pane === "right" && (
        <span className="bg-background grid flex-1 content-start gap-1 rounded p-1.5">
          <span className="bg-primary/50 h-2 w-3/4 rounded" />
          <span className="bg-muted-foreground/20 h-1.5 rounded" />
          <span className="bg-muted-foreground/20 h-1.5 w-5/6 rounded" />
        </span>
      )}
    </div>
  );
}

/* ---------- règles ---------- */

const newRule = (): Rule => ({
  id: crypto.randomUUID(),
  enabled: true,
  field: "from",
  value: "",
  labelId: null,
  markRead: false,
  star: false,
  archive: false,
});

const NO_LABEL = "aucun";

function RuleDialog({ rule, onClose }: { rule: Rule | null; onClose: () => void }) {
  const { t } = useTranslation(["email", "common"]);
  const { settings, update } = useEmailSettings();
  const { emails } = useEmails();
  const [draft, setDraft] = useState<Rule>(rule ?? newRule());
  useEffect(() => {
    if (rule) setDraft(rule);
  }, [rule]);
  const isNew = rule ? !settings.rules.some((r) => r.id === rule.id) : true;
  const matching = draft.value.trim()
    ? emails.filter((e) => e.folder !== "sent" && e.folder !== "trash" && ruleMatches({ ...draft, enabled: true }, e))
        .length
    : 0;
  const hasAction = Boolean(draft.labelId) || draft.markRead || draft.star || draft.archive;
  const fieldOptions = RULE_FIELDS.map((value) => ({ value, label: t(`rules.fields.${value}`) }));
  const labelOptions = [
    { value: NO_LABEL, label: t("ruleDialog.noLabel") },
    ...settings.labels.map((l) => ({ value: l.id, label: l.name })),
  ];

  const save = () => {
    update((s) => ({
      rules: isNew ? [...s.rules, draft] : s.rules.map((r) => (r.id === draft.id ? draft : r)),
    }));
    toast.success(isNew ? t("ruleDialog.created") : t("ruleDialog.updated"), {
      description: t("ruleDialog.appliesNext"),
    });
    onClose();
  };

  const flags = ["markRead", "star", "archive"] as const;

  return (
    <Dialog open={Boolean(rule)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isNew ? t("ruleDialog.newTitle") : t("ruleDialog.editTitle")}</DialogTitle>
          <DialogDescription>{t("ruleDialog.description")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">{t("ruleDialog.if")}</legend>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
              <Select
                items={fieldOptions}
                value={draft.field}
                onValueChange={(v) => v && setDraft((d) => ({ ...d, field: v as Rule["field"] }))}
              >
                <SelectTrigger className="w-full" aria-label={t("ruleDialog.field")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {fieldOptions.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="text-muted-foreground text-sm">{t("ruleDialog.contains")}</span>
              <Input
                value={draft.value}
                onChange={(e) => setDraft((d) => ({ ...d, value: e.target.value }))}
                placeholder={t("ruleDialog.valuePlaceholder")}
                aria-label={t("ruleDialog.valueLabel")}
                autoFocus
              />
            </div>
            <p className="text-muted-foreground text-xs">
              {draft.value.trim() ? t("ruleDialog.matching", { count: matching }) : t("ruleDialog.hint")}
            </p>
          </fieldset>

          <fieldset className="grid gap-3">
            <legend className="mb-2 text-sm font-medium">{t("ruleDialog.then")}</legend>
            <div className="grid gap-1.5">
              <FieldLabel className="text-muted-foreground text-xs font-normal">
                {t("ruleDialog.applyLabel")}
              </FieldLabel>
              <Select
                items={labelOptions}
                value={draft.labelId ?? NO_LABEL}
                onValueChange={(v) => setDraft((d) => ({ ...d, labelId: !v || v === NO_LABEL ? null : v }))}
              >
                <SelectTrigger className="w-full" aria-label={t("ruleDialog.label")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {labelOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.value !== NO_LABEL && (
                        <LabelDot hue={settings.labels.find((l) => l.id === o.value)?.hue ?? 0} />
                      )}
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {flags.map((f) => (
              <label key={f} className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox checked={draft[f]} onCheckedChange={(v) => setDraft((d) => ({ ...d, [f]: Boolean(v) }))} />
                {t(`ruleDialog.flags.${f}`)}
              </label>
            ))}
          </fieldset>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("common:actions.cancel")}
          </Button>
          <Button onClick={save} disabled={!draft.value.trim() || !hasAction}>
            {isNew ? t("ruleDialog.create") : t("common:actions.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- libellés ---------- */

function HuePicker({ hue, onChange, disabled }: { hue: number; onChange: (hue: number) => void; disabled?: boolean }) {
  const { t } = useTranslation(["email", "common"]);
  return (
    <Popover>
      <PopoverTrigger
        disabled={disabled}
        aria-label={t("labels.color")}
        className="hover:bg-muted grid size-8 shrink-0 place-items-center rounded-md disabled:opacity-60"
      >
        <LabelDot hue={hue} className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2">
        <div className="grid grid-cols-4 gap-1.5">
          {LABEL_HUES.map((h) => (
            <button
              key={h}
              type="button"
              aria-label={t("labels.hue", { hue: h })}
              aria-pressed={h === hue}
              onClick={() => onChange(h)}
              className={cn("grid size-7 place-items-center rounded-md", {
                "bg-muted ring-ring ring-2": h === hue,
                "hover:bg-muted": h !== hue,
              })}
            >
              <LabelDot hue={h} className="size-4" />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ---------- panneau ---------- */

/** Réglages des e-mails : affichage, règles, libellés, expéditeurs bloqués, signature, réponse automatique. */
export function EmailSettingsPanel() {
  const { t } = useTranslation(["email", "common"]);
  const { can } = useServices();
  const editable = can("email", "update");
  const { settings, update, reset } = useEmailSettings();
  // Sommaire : section en cours de lecture.
  const { active: activeSection, goTo: goToSection } = useActiveSection(SECTION_IDS);
  const { emails, applyRulesToAll, dropLabel } = useEmails();
  const [editing, setEditing] = useState<Rule | null>(null);
  const [newLabel, setNewLabel] = useState("");
  const [newHue, setNewHue] = useState(LABEL_HUES[0]!);
  const [blockInput, setBlockInput] = useState("");
  const [signature, setSignature] = useState(settings.signature);
  const [autoReply, setAutoReply] = useState(settings.autoReply);
  // Brouillons repris des réglages enregistrés (chargés après l'hydratation).
  useEffect(() => setSignature(settings.signature), [settings.signature]);
  useEffect(() => setAutoReply(settings.autoReply), [settings.autoReply]);

  const saved = (message: string = t("settings.saved")) => toast.success(message);
  const countOf = (labelId: string) => emails.filter((e) => e.labels.includes(labelId)).length;

  const addLabel = () => {
    const name = newLabel.trim();
    if (!name) return;
    if (settings.labels.some((l) => l.name.toLowerCase() === name.toLowerCase())) {
      toast.error(t("labels.exists"));
      return;
    }
    update((s) => ({ labels: [...s.labels, { id: crypto.randomUUID(), name, hue: newHue }] }));
    setNewLabel("");
    setNewHue(LABEL_HUES[(LABEL_HUES.indexOf(newHue) + 1) % LABEL_HUES.length]!);
    saved(t("labels.created"));
  };

  const addBlocked = () => {
    const v = blockInput.trim().toLowerCase();
    const domain = /^@[^\s@]+\.[^\s@]{2,}$/.test(v);
    if (!domain && !isValidEmail(v)) {
      toast.error(t("blocked.invalid"), { description: t("blocked.invalidDescription") });
      return;
    }
    if (settings.blocked.includes(v)) return setBlockInput("");
    update((s) => ({ blocked: [...s.blocked, v] }));
    setBlockInput("");
    saved(t("blocked.blocked"));
  };

  const displayDefault =
    settings.readingPane === DEFAULT_SETTINGS.readingPane &&
    settings.density === DEFAULT_SETTINGS.density &&
    settings.snippets === DEFAULT_SETTINGS.snippets;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
      {/* Sommaire, collé sous la barre d'onglets. */}
      <nav aria-label={t("settings.nav")} className="hidden lg:sticky lg:top-20 lg:grid lg:gap-0.5">
        {SETTINGS_SECTIONS.map((id) => {
          const current = activeSection === `email-${id}`;
          return (
            <a
              key={id}
              href={`#email-${id}`}
              aria-current={current ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                goToSection(`email-${id}`);
              }}
              className={cn("relative rounded-md px-2.5 py-1.5 text-sm transition-colors", {
                "bg-primary/10 text-primary font-medium before:bg-primary before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full":
                  current,
                "text-muted-foreground hover:bg-muted hover:text-foreground": !current,
              })}
            >
              {t(`settings.sections.${id}`)}
            </a>
          );
        })}
      </nav>

      <div className="grid min-w-0 gap-6">
        {!editable && (
          <p className="bg-muted text-muted-foreground rounded-lg px-4 py-3 text-sm">{t("settings.readOnly")}</p>
        )}

        {/* ---------- affichage ---------- */}
        <Section
          id="affichage"
          description={t("display.description")}
          action={
            <Button
              variant="outline"
              size="sm"
              disabled={!editable || displayDefault}
              onClick={() => {
                reset(["readingPane", "density", "snippets"]);
                saved(t("display.defaultRestored"));
              }}
            >
              <RotateCcw /> {t("display.default")}
            </Button>
          }
        >
          <div className="grid gap-2">
            <p className="text-sm font-medium">{t("display.readingPane")}</p>
            <ChoiceCards<ReadingPane>
              label={t("display.readingPane")}
              value={settings.readingPane}
              disabled={!editable}
              onChange={(readingPane) => {
                update({ readingPane });
                saved();
              }}
              options={[
                {
                  value: "right",
                  title: t("display.pane.rightTitle"),
                  description: t("display.pane.rightDescription"),
                  sketch: <PaneSketch pane="right" />,
                },
                {
                  value: "none",
                  title: t("display.pane.noneTitle"),
                  description: t("display.pane.noneDescription"),
                  sketch: <PaneSketch pane="none" />,
                },
              ]}
            />
          </div>
          <div className="grid gap-2">
            <p className="text-sm font-medium">{t("display.density")}</p>
            <ChoiceCards<Density>
              label={t("display.density")}
              value={settings.density}
              disabled={!editable}
              onChange={(density) => {
                update({ density });
                saved();
              }}
              options={[
                {
                  value: "comfortable",
                  title: t("display.densities.comfortableTitle"),
                  description: t("display.densities.comfortableDescription"),
                },
                {
                  value: "compact",
                  title: t("display.densities.compactTitle"),
                  description: t("display.densities.compactDescription"),
                },
              ]}
            />
          </div>
          <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
            <Switch
              checked={settings.snippets}
              disabled={!editable}
              onCheckedChange={(snippets) => {
                update({ snippets });
                saved();
              }}
            />
            {t("display.snippets")}
          </label>
        </Section>

        {/* ---------- règles ---------- */}
        <Section
          id="regles"
          description={t("rules.description")}
          action={
            editable && (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const n = applyRulesToAll();
                    toast.success(n ? t("rules.sorted", { count: n }) : t("rules.noneToSort"), {
                      description: t("rules.appliedDescription"),
                    });
                  }}
                >
                  <Wand2 /> {t("rules.applyAll")}
                </Button>
                <Button size="sm" onClick={() => setEditing(newRule())}>
                  <Plus /> {t("rules.new")}
                </Button>
              </div>
            )
          }
        >
          {settings.rules.length === 0 ? (
            <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
              {t("rules.empty")}
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {settings.rules.map((r) => {
                const rule = describeRule(r, settings.labels);
                const condition = t(`rules.condition.${rule.field}`, { value: rule.value });
                const actions = rule.actions.length
                  ? rule.actions
                      .map((a) =>
                        a === "label"
                          ? t("rules.actions.label", { name: rule.label?.name ?? t("rules.actions.labelDeleted") })
                          : t(`rules.actions.${a}`),
                      )
                      .join(", ")
                  : t("rules.actions.none");
                return (
                  <li key={r.id} className={cn("flex items-center gap-3 px-3 py-2.5", !r.enabled && "opacity-60")}>
                    <Switch
                      checked={r.enabled}
                      disabled={!editable}
                      aria-label={r.enabled ? t("rules.disable") : t("rules.enable")}
                      onCheckedChange={(enabled) => {
                        update((s) => ({ rules: s.rules.map((x) => (x.id === r.id ? { ...x, enabled } : x)) }));
                        saved(enabled ? t("rules.enabled") : t("rules.disabled"));
                      }}
                    />
                    <span className="grid min-w-0 flex-1">
                      <span className="truncate text-sm">{condition}</span>
                      <span className="text-muted-foreground truncate text-xs">→ {actions}</span>
                    </span>
                    {editable && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={t("rules.edit")}
                          onClick={() => setEditing(r)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={t("rules.delete")}
                          onClick={() => {
                            update((s) => ({ rules: s.rules.filter((x) => x.id !== r.id) }));
                            toast.success(t("rules.deleted"), {
                              action: {
                                label: t("common:actions.cancel"),
                                onClick: () => update((s) => ({ rules: [...s.rules, r] })),
                              },
                            });
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        {/* ---------- libellés ---------- */}
        <Section id="libelles" description={t("labels.description")}>
          <ul className="divide-y rounded-lg border">
            {settings.labels.map((l) => (
              <li key={l.id} className="flex items-center gap-2 px-2 py-1.5">
                <HuePicker
                  hue={l.hue}
                  disabled={!editable}
                  onChange={(hue) =>
                    update((s) => ({ labels: s.labels.map((x) => (x.id === l.id ? { ...x, hue } : x)) }))
                  }
                />
                <Input
                  key={l.name}
                  defaultValue={l.name}
                  disabled={!editable}
                  aria-label={t("labels.name", { name: l.name })}
                  className="h-8 min-w-0 flex-1 border-transparent shadow-none hover:border-input"
                  onBlur={(e) => {
                    const name = e.target.value.trim();
                    if (!name || name === l.name) return void (e.target.value = l.name);
                    update((s) => ({ labels: s.labels.map((x) => (x.id === l.id ? { ...x, name } : x)) }));
                    saved(t("labels.renamed"));
                  }}
                  onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                />
                <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                  {t("messageCount", { count: countOf(l.id) })}
                </span>
                {editable && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("labels.delete", { name: l.name })}
                    onClick={() => {
                      update((s) => ({
                        labels: s.labels.filter((x) => x.id !== l.id),
                        rules: s.rules.map((r) => (r.labelId === l.id ? { ...r, labelId: null } : r)),
                      }));
                      dropLabel(l.id);
                      toast.success(t("labels.deleted", { name: l.name }), {
                        description: t("labels.deletedDescription"),
                      });
                    }}
                  >
                    <Trash2 />
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {editable && (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                addLabel();
              }}
            >
              <HuePicker hue={newHue} onChange={setNewHue} />
              <Input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder={t("labels.newPlaceholder")}
                aria-label={t("labels.newName")}
                className="min-w-0 flex-1"
              />
              <Button type="submit" variant="outline" disabled={!newLabel.trim()}>
                <Plus /> {t("common:actions.add")}
              </Button>
            </form>
          )}
        </Section>

        {/* ---------- expéditeurs bloqués ---------- */}
        <Section id="expediteurs" description={t("blocked.description")}>
          {settings.blocked.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {settings.blocked.map((b) => (
                <li key={b} className="bg-muted inline-flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-sm">
                  {b}
                  {editable && (
                    <button
                      type="button"
                      aria-label={t("blocked.unblock", { address: b })}
                      onClick={() => {
                        update((s) => ({ blocked: s.blocked.filter((x) => x !== b) }));
                        saved(t("blocked.unblocked"));
                      }}
                      className="hover:bg-foreground/10 rounded-full p-0.5"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">{t("blocked.none")}</p>
          )}
          {editable && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                addBlocked();
              }}
            >
              <Input
                value={blockInput}
                onChange={(e) => setBlockInput(e.target.value)}
                placeholder={t("blocked.placeholder")}
                aria-label={t("blocked.label")}
                className="min-w-0 flex-1"
              />
              <Button type="submit" variant="outline" disabled={!blockInput.trim()}>
                {t("blocked.block")}
              </Button>
            </form>
          )}
        </Section>

        {/* ---------- signature ---------- */}
        <Section id="signature" description={t("signature.description")}>
          <Textarea
            value={signature}
            onChange={(e) => setSignature(e.target.value)}
            disabled={!editable}
            placeholder={t("signature.placeholder")}
            aria-label={t("settings.sections.signature")}
            className="min-h-28"
          />
          {editable && (
            <div className="flex justify-end">
              <Button
                disabled={signature === settings.signature}
                onClick={() => {
                  update({ signature });
                  saved(t("signature.saved"));
                }}
              >
                {t("signature.save")}
              </Button>
            </div>
          )}
        </Section>

        {/* ---------- réponse automatique ---------- */}
        <Section id="absence" description={t("autoReply.description")}>
          <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
            <Switch
              checked={autoReply.enabled}
              disabled={!editable}
              onCheckedChange={(enabled) => setAutoReply((a) => ({ ...a, enabled }))}
            />
            {t("autoReply.enable")}
          </label>
          {autoReply.enabled && (
            <div className="grid gap-3">
              <Input
                value={autoReply.subject}
                onChange={(e) => setAutoReply((a) => ({ ...a, subject: e.target.value }))}
                disabled={!editable}
                placeholder={t("autoReply.subject")}
                aria-label={t("autoReply.subjectLabel")}
              />
              <Textarea
                value={autoReply.message}
                onChange={(e) => setAutoReply((a) => ({ ...a, message: e.target.value }))}
                disabled={!editable}
                aria-label={t("autoReply.messageLabel")}
                className="min-h-28"
              />
            </div>
          )}
          {editable && (
            <div className="flex justify-end">
              <Button
                disabled={JSON.stringify(autoReply) === JSON.stringify(settings.autoReply)}
                onClick={() => {
                  update({ autoReply });
                  saved(autoReply.enabled ? t("autoReply.enabled") : t("autoReply.saved"));
                }}
              >
                {t("common:actions.save")}
              </Button>
            </div>
          )}
        </Section>
      </div>

      <RuleDialog rule={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
