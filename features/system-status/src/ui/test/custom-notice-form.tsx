"use client";

import { Send } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@casier/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@casier/ui/components/card";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Switch } from "@casier/ui/components/switch";
import { Textarea } from "@casier/ui/components/textarea";
import { cn } from "@casier/ui/lib/utils";

import { useNoticeCopy } from "../../application/use-notice-copy";
import {
  isBlockingNotice,
  isIslandNotice,
  STATUS_ACTIONS,
  STATUS_KINDS,
  type StatusAction,
  type StatusKind,
  type SystemNotice,
} from "../../domain/status";
import { STATUS_VISUAL } from "../status-style";

type ServiceOption = "none" | "api" | "auth" | "documents" | "cashJournal" | "mail" | "custom";
type ActionOption = "none" | StatusAction;

type CustomNoticeFormProps = {
  onPublish: (notice: SystemNotice) => void;
};

const CUSTOM_NOTICE_ID = "test.custom";

const SERVICE_OPTIONS: readonly ServiceOption[] = ["none", "api", "auth", "documents", "cashJournal", "mail", "custom"];

/** Formulaire de création d'une alerte système personnalisée pour tester le rendu en direct. */
export function CustomNoticeForm({ onPublish }: CustomNoticeFormProps) {
  const { t } = useNoticeCopy();
  const [kind, setKind] = useState<StatusKind>("incident");
  const [serviceOption, setServiceOption] = useState<ServiceOption>("documents");
  const [customService, setCustomService] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [action, setAction] = useState<ActionOption>("retry");
  const [dismissible, setDismissible] = useState(true);

  const blocking = isBlockingNotice({ id: CUSTOM_NOTICE_ID, kind });
  const island = isIslandNotice({ id: CUSTOM_NOTICE_ID, kind });
  const effectiveService =
    serviceOption === "none"
      ? undefined
      : serviceOption === "custom"
        ? customService.trim() || undefined
        : serviceOption;

  const placementText = island
    ? t("test.custom.placementIsland")
    : effectiveService
      ? t("test.custom.placementHeaderAndBanner")
      : t("test.custom.placementHeaderOnly");

  const serviceOptionLabel = (option: ServiceOption) => {
    if (option === "none") return t("test.custom.serviceNone");
    if (option === "custom") return t("test.custom.customServiceLabel");
    return t(`services.${option}`);
  };

  const actionOptionLabel = (option: ActionOption) => {
    if (option === "none") return t("test.custom.actionNone");
    return t(`actions.${option}`);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onPublish({
      id: CUSTOM_NOTICE_ID,
      kind,
      service: effectiveService,
      title: title.trim() || undefined,
      message: message.trim() || undefined,
      action: action === "none" ? undefined : action,
      dismissible: blocking ? false : dismissible,
      startedAt: new Date().toISOString(),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("test.custom.title")}</CardTitle>
        <CardDescription>{t("test.custom.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-5">
          <div className="grid gap-2">
            <Label>{t("test.custom.kindLabel")}</Label>
            <div className="flex flex-wrap gap-2">
              {STATUS_KINDS.map((option) => {
                const visual = STATUS_VISUAL[option];
                const Icon = visual.icon;
                const active = kind === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setKind(option)}
                    className={cn(
                      "focus-visible:ring-ring/50 inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px]",
                      {
                        [visual.surfaceClass]: active,
                        "text-muted-foreground hover:text-foreground hover:bg-muted": !active,
                      },
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden />
                    {t(`kinds.${option}.label`)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="status-service">{t("test.custom.serviceLabel")}</Label>
              <Select value={serviceOption} onValueChange={(v) => setServiceOption(v as ServiceOption)}>
                <SelectTrigger id="status-service" className="w-full">
                  <SelectValue>{serviceOptionLabel(serviceOption)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {SERVICE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {serviceOptionLabel(option)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="status-action">{t("test.custom.actionLabel")}</Label>
              <Select value={action} onValueChange={(v) => setAction(v as ActionOption)}>
                <SelectTrigger id="status-action" className="w-full">
                  <SelectValue>{actionOptionLabel(action)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{actionOptionLabel("none")}</SelectItem>
                  {STATUS_ACTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {actionOptionLabel(option)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {serviceOption === "custom" ? (
            <div className="grid gap-2">
              <Label htmlFor="status-custom-service">{t("test.custom.customServiceLabel")}</Label>
              <Input
                id="status-custom-service"
                value={customService}
                onChange={(e) => setCustomService(e.target.value)}
                placeholder={t("test.custom.customServicePlaceholder")}
              />
            </div>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="status-title">{t("test.custom.titleLabel")}</Label>
            <Input
              id="status-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t(`kinds.${kind}.title`)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="status-message">{t("test.custom.messageLabel")}</Label>
            <Textarea
              id="status-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t(`kinds.${kind}.description`)}
              rows={2}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed px-3.5 py-2.5">
            <div className="grid gap-0.5">
              <Label htmlFor="status-dismissible" className="text-sm font-medium">
                {t("test.custom.dismissibleLabel")}
              </Label>
              {blocking ? <p className="text-muted-foreground text-xs">{t("test.custom.dismissibleLocked")}</p> : null}
            </div>
            <Switch
              id="status-dismissible"
              checked={!blocking && dismissible}
              disabled={blocking}
              onCheckedChange={(checked) => setDismissible(checked)}
            />
          </div>

          <div className="bg-muted/50 flex flex-wrap items-center justify-between gap-3 rounded-lg px-3.5 py-2.5">
            <div className="grid gap-0.5 text-xs">
              <span className="text-muted-foreground">{t("test.custom.placementLabel")}</span>
              <span className="font-medium">{placementText}</span>
            </div>
            <Button type="submit" size="sm">
              <Send /> {t("test.custom.publish")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
