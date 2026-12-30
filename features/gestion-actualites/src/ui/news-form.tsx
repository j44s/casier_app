"use client";

import { Plus } from "lucide-react";
import type * as React from "react";
import { useState } from "react";
import { toast } from "sonner";

import { today as todayIso } from "@casier/core/dates";
import { formatNewsDate, INCOME_CATEGORIES, LEGAL_FORMS, type NewsItem } from "@casier/actualites/domain/news";
import { NewsCard } from "@casier/actualites/ui/news-card";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { SheetDescription, SheetHeader, SheetTitle } from "@casier/ui/components/sheet";
import { Switch } from "@casier/ui/components/switch";
import { Textarea } from "@casier/ui/components/textarea";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { ActivityChip, ActivityDivisionsPanel, ActivitySectionsPanel, SlidePanels } from "./activity-picker";

const TITLE_MAX = 120;
const EXCERPT_MAX = 300;
/** Teintes de l'illustration sans image : attribuée automatiquement à la création. */
const HUES = [35, 75, 145, 175, 220, 260, 300, 350];
const ALL = "all";
const isUrl = (v: string) => /^https?:\/\/\S+\.\S+/.test(v);

/** Formulaire d'une actualité (panneau latéral), avec aperçu et choix des activités NAF ciblées. */
export function NewsForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: NewsItem;
  onSave: (item: NewsItem) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation(["gestion-actualites", "common"]);
  const locale = useLocale();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [date, setDate] = useState(initial?.date ?? todayIso());
  const [published, setPublished] = useState(initial?.published !== false);
  const [hue] = useState(() => initial?.hue ?? HUES[Math.floor(Math.random() * HUES.length)]);
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [activities, setActivities] = useState<string[]>(initial?.activities ?? []);
  const [legalForm, setLegalForm] = useState(initial?.conditions?.legalForm ?? ALL);
  const [incomeCategory, setIncomeCategory] = useState(initial?.conditions?.incomeCategory ?? ALL);
  const [payroll, setPayroll] = useState(initial?.conditions?.payrollEngagement ?? false);
  // Navigation dans le panneau : 0 = formulaire, 1 = sections NAF, 2 = divisions d'une section.
  const [view, setView] = useState(0);
  const [pending, setPending] = useState<string[]>([]);
  const [openSection, setOpenSection] = useState("A");
  const saveActivities = () => {
    setActivities(pending);
    setView(0);
  };
  const [submitted, setSubmitted] = useState(false);

  const errors = {
    date: !date ? t("form.errors.date") : undefined,
    title: !title.trim() ? t("form.errors.title") : undefined,
    excerpt: !excerpt.trim() ? t("form.errors.excerpt") : undefined,
    imageUrl: imageUrl.trim() && !isUrl(imageUrl.trim()) ? t("form.errors.url") : undefined,
    url: url.trim() && !isUrl(url.trim()) ? t("form.errors.url") : undefined,
  };
  const hasErrors = Object.values(errors).some(Boolean);
  const show = (k: keyof typeof errors) => submitted && errors[k];

  const conditions = {
    ...(legalForm !== ALL ? { legalForm } : {}),
    ...(incomeCategory !== ALL ? { incomeCategory } : {}),
    ...(payroll ? { payrollEngagement: true } : {}),
  };
  const draft: NewsItem = {
    id: initial?.id ?? `actu-${Date.now()}`,
    title: title.trim() || t("form.title"),
    excerpt: excerpt.trim() || t("form.excerptPlaceholder"),
    date: date || todayIso(),
    hue,
    published,
    activities,
    ...(url.trim() ? { url: url.trim() } : {}),
    ...(imageUrl.trim() && isUrl(imageUrl.trim()) ? { imageUrl: imageUrl.trim() } : {}),
    ...(Object.keys(conditions).length ? { conditions } : {}),
  };
  const future = Boolean(date) && date > todayIso();

  return (
    <SlidePanels index={view}>
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
          if (hasErrors) {
            toast.error(t("form.fixErrors"));
            return;
          }
          onSave(draft);
        }}
      >
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg font-semibold">{initial ? t("form.editTitle") : t("page.add")}</SheetTitle>
          <SheetDescription>{t("form.description")}</SheetDescription>
        </SheetHeader>

        <div className="grid min-h-0 flex-1 content-start gap-8 overflow-y-auto px-6 py-6">
          <FormSection title={t("form.publicationSection")}>
            <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
              <Field label={t("page.publicationDate")} required htmlFor="news-date" error={show("date")}>
                <Input
                  id="news-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  aria-invalid={Boolean(show("date"))}
                />
              </Field>
              <label className="bg-muted/40 flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2">
                <Switch checked={published} onCheckedChange={setPublished} />
                <span className="grid text-sm">
                  <span className="font-medium">{t("form.publish")}</span>
                  <span className="text-muted-foreground text-xs">
                    {!published
                      ? t("form.hidden")
                      : future
                        ? t("form.visibleFrom", { date: formatNewsDate(date, locale) })
                        : t("form.visibleNow")}
                  </span>
                </span>
              </label>
            </div>
          </FormSection>

          <FormSection title={t("form.contentSection")} required>
            <div className="grid gap-6 sm:grid-cols-[220px_minmax(0,1fr)]">
              <div className="grid content-start gap-3">
                <p className="text-muted-foreground text-xs font-medium">{t("form.preview")}</p>
                <div className="pointer-events-none">
                  <NewsCard news={draft} />
                </div>
              </div>
              <div className="grid content-start gap-4">
                <Field
                  label={t("form.title")}
                  required
                  htmlFor="news-title"
                  error={show("title")}
                  count={`${title.length}/${TITLE_MAX}`}
                >
                  <Input
                    id="news-title"
                    value={title}
                    maxLength={TITLE_MAX}
                    onChange={(e) => setTitle(e.target.value)}
                    aria-invalid={Boolean(show("title"))}
                  />
                </Field>
                <Field
                  label={t("form.excerpt")}
                  required
                  htmlFor="news-excerpt"
                  error={show("excerpt")}
                  count={`${excerpt.length}/${EXCERPT_MAX}`}
                >
                  <Textarea
                    id="news-excerpt"
                    value={excerpt}
                    maxLength={EXCERPT_MAX}
                    onChange={(e) => setExcerpt(e.target.value)}
                    aria-invalid={Boolean(show("excerpt"))}
                    className="min-h-28"
                  />
                </Field>
                <Field label={t("form.imageUrl")} htmlFor="news-image" error={show("imageUrl")}>
                  <Input
                    id="news-image"
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    aria-invalid={Boolean(show("imageUrl"))}
                  />
                </Field>
                <Field label={t("form.url")} htmlFor="news-url" error={show("url")}>
                  <Input
                    id="news-url"
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    aria-invalid={Boolean(show("url"))}
                  />
                </Field>
              </div>
            </div>
          </FormSection>

          <FormSection
            title={t("form.activitiesSection")}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPending(activities);
                  setView(1);
                }}
              >
                <Plus /> {t("activities.add")}
              </Button>
            }
          >
            {activities.length ? (
              <ul className="flex flex-wrap gap-1.5">
                {activities.map((id) => (
                  <li key={id} className="max-w-full">
                    <ActivityChip id={id} onRemove={() => setActivities((a) => a.filter((x) => x !== id))} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-5 text-center text-sm">
                {t("form.noActivities")}
              </p>
            )}
          </FormSection>

          <FormSection title={t("form.conditionsSection")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("form.legalForm")} htmlFor="news-legal-form">
                <ConditionSelect
                  id="news-legal-form"
                  value={legalForm}
                  onChange={setLegalForm}
                  allLabel={t("form.allLegalForms")}
                  options={LEGAL_FORMS}
                />
              </Field>
              <Field label={t("form.incomeCategory")} htmlFor="news-income">
                <ConditionSelect
                  id="news-income"
                  value={incomeCategory}
                  onChange={setIncomeCategory}
                  allLabel={t("form.allIncomeCategories")}
                  options={INCOME_CATEGORIES}
                />
              </Field>
            </div>
            <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
              <Switch checked={payroll} onCheckedChange={setPayroll} />
              {t("form.payroll")}
            </label>
          </FormSection>
        </div>

        <div className="bg-background flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4">
          <p className="text-muted-foreground text-xs">
            {t("form.requiredFields")} <span className="text-destructive">*</span>
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              {t("common:actions.cancel")}
            </Button>
            <Button type="submit">{t("form.submit")}</Button>
          </div>
        </div>
      </form>

      <ActivitySectionsPanel
        selection={pending}
        onChange={setPending}
        onOpenSection={(code) => {
          setOpenSection(code);
          setView(2);
        }}
        onBack={() => setView(0)}
        onSave={saveActivities}
      />

      <ActivityDivisionsPanel
        code={openSection}
        selection={pending}
        onChange={setPending}
        onBack={() => setView(1)}
        onSave={saveActivities}
      />
    </SlidePanels>
  );
}

function ConditionSelect({
  id,
  value,
  onChange,
  allLabel,
  options,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  allLabel: string;
  options: string[];
}) {
  const items = [{ value: ALL, label: allLabel }, ...options.map((o) => ({ value: o, label: o }))];
  return (
    <Select items={items} value={value} onValueChange={(v) => onChange(v ?? ALL)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((it) => (
          <SelectItem key={it.value} value={it.value}>
            {it.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function FormSection({
  title,
  required,
  action,
  children,
}: {
  title: string;
  required?: boolean;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
        <h3 className="font-semibold">
          {title}
          {required && <span className="text-destructive"> *</span>}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  required,
  htmlFor,
  error,
  count,
  children,
}: {
  label: string;
  required?: boolean;
  htmlFor: string;
  error?: string | false;
  count?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid content-start gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={htmlFor}>
          {label}
          {required && <span className="text-destructive">*</span>}
        </Label>
        {count && <span className="text-muted-foreground text-xs tabular-nums">{count}</span>}
      </div>
      {children}
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  );
}
