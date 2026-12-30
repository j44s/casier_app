"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ENVIRONMENTS } from "@casier/core/environments";
import { useSessionEnvironment } from "@casier/account/lib/session-environment";
import { Badge } from "@casier/ui/components/badge";
import { Button } from "@casier/ui/components/button";
import { Card } from "@casier/ui/components/card";
import { Checkbox } from "@casier/ui/components/checkbox";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { RecipientsInput } from "@casier/ui/components/recipients-input";
import { PageStack } from "@casier/ui/components/page-stack";
import { Textarea } from "@casier/ui/components/textarea";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { formatList } from "@casier/core/i18n";

import { contacts, useAssistanceSettings } from "./application/use-assistance-settings";
import { type AssistanceSettings, type AssistanceTarget, DEFAULT_ASSISTANCE } from "./domain/assistance";

/** Paramètres de l'utilisateur : à quelle assistance envoyer les demandes, selon l'environnement. */
export default function AssistanceSettingsPage() {
  const { t } = useTranslation(["assistance", "common"]);
  const locale = useLocale();
  const { settings, save } = useAssistanceSettings();
  // Environnement choisi à la connexion, signalé « Environnement actuel ».
  const currentEnvironment = useSessionEnvironment();
  const [draft, setDraft] = useState<AssistanceSettings>(settings);
  const [submitted, setSubmitted] = useState(false);

  // Les paramètres enregistrés arrivent après le premier rendu (navigateur) : on repart d'eux.
  useEffect(() => setDraft(settings), [settings]);

  const update = (env: keyof AssistanceSettings, patch: Partial<AssistanceTarget>) =>
    setDraft((d) => ({ ...d, [env]: { ...d[env], ...patch } }));

  const missing = ENVIRONMENTS.filter(({ value }) => draft[value].recipients.length === 0);
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);

  const submit = () => {
    setSubmitted(true);
    if (missing.length) return;
    save(draft);
    toast.success(t("settings.saved"));
  };

  return (
    <PageStack>
      <div className="page-container flex flex-col gap-6 py-8">
        <h1 className="sr-only">{t("title")}</h1>

        <form
          noValidate
          className="grid max-w-3xl gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {ENVIRONMENTS.map(({ value }) => {
            const target = draft[value];
            const invalid = submitted && target.recipients.length === 0;
            return (
              <Card key={value} className="gap-4 px-5 py-5">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">{t(`common:environments.${value}`)}</h2>
                  {value === currentEnvironment && (
                    <Badge variant="secondary">{t("settings.currentEnvironment")}</Badge>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${value}-recipients`}>{t("settings.recipients")}</Label>
                  <RecipientsInput
                    id={`${value}-recipients`}
                    value={target.recipients}
                    onChange={(recipients) => update(value, { recipients })}
                    invalid={invalid}
                    suggestions={contacts()}
                  />
                  {invalid && <p className="text-destructive text-sm">{t("settings.recipientsMissing")}</p>}
                </div>

                <div className="grid gap-4 sm:grid-cols-[200px_1fr] sm:items-end">
                  <div className="grid gap-2">
                    <Label htmlFor={`${value}-prefix`}>{t("settings.subjectPrefix")}</Label>
                    <Input
                      id={`${value}-prefix`}
                      value={target.subjectPrefix}
                      onChange={(e) => update(value, { subjectPrefix: e.target.value })}
                      placeholder="[PROD]"
                      maxLength={20}
                    />
                  </div>
                  <Label className="flex items-center gap-2 pb-2 font-normal">
                    <Checkbox
                      checked={target.attachContext}
                      onCheckedChange={(v) => update(value, { attachContext: Boolean(v) })}
                    />
                    {t("settings.attachContext")}
                  </Label>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${value}-help`}>{t("settings.helpText")}</Label>
                  <Textarea
                    id={`${value}-help`}
                    value={target.helpText}
                    onChange={(e) => update(value, { helpText: e.target.value })}
                    placeholder={t("settings.helpTextPlaceholder")}
                    maxLength={300}
                    className="min-h-16"
                  />
                  <p className="text-muted-foreground text-xs">{t("settings.helpTextHint")}</p>
                </div>
              </Card>
            );
          })}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={!dirty}>
              {t("common:actions.save")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setDraft(DEFAULT_ASSISTANCE);
                setSubmitted(false);
              }}
            >
              {t("settings.restoreDefaults")}
            </Button>
            {submitted && missing.length > 0 && (
              <p className="text-destructive text-sm">
                {t("settings.missingFor", {
                  environments: formatList(
                    locale,
                    missing.map((m) => t(`common:environments.${m.value}`)),
                  ),
                })}
              </p>
            )}
          </div>
        </form>
      </div>
    </PageStack>
  );
}
