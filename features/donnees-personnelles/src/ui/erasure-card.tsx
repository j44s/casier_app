"use client";

import { CalendarClock, ShieldAlert, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { intlLocale } from "@casier/core/i18n";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@casier/ui/components/alert-dialog";
import { Button } from "@casier/ui/components/button";
import { Card } from "@casier/ui/components/card";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { Textarea } from "@casier/ui/components/textarea";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { useErasureRequest } from "../application/use-erasure-request";
import { ERASURE_DELAY_DAYS, erasureDeadline } from "../domain/erasure";

/** Droit à l'oubli : demande d'effacement du compte et de ses données. */
export function ErasureCard() {
  const { t } = useTranslation(["donnees-personnelles", "common"]);
  const locale = useLocale();
  const formatDay = (d: Date) =>
    d.toLocaleDateString(intlLocale(locale), { day: "numeric", month: "long", year: "numeric" });
  /** Mot à saisir pour confirmer la demande d'effacement (« SUPPRIMER », « DELETE »). */
  const confirmWord = t("erasure.confirmWord");
  const { request, submit, cancel } = useErasureRequest();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState("");
  const confirmed = confirm.trim().toUpperCase() === confirmWord;

  const close = (o: boolean) => {
    setOpen(o);
    if (!o) {
      setReason("");
      setConfirm("");
    }
  };

  const deadline = request ? erasureDeadline(request) : null;

  return (
    <Card className="border-destructive/30 gap-4 px-5 py-5">
      <div className="flex items-start gap-3">
        <span className="bg-destructive/10 text-destructive grid size-10 shrink-0 place-items-center rounded-lg">
          <ShieldAlert className="size-5" />
        </span>
        <div className="grid gap-1">
          <h2 className="font-semibold">{t("erasure.title")}</h2>
          <p className="text-muted-foreground text-sm">{t("erasure.description", { days: ERASURE_DELAY_DAYS })}</p>
        </div>
      </div>

      {request && deadline ? (
        <div className="grid gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <CalendarClock className="size-4 shrink-0 text-amber-700 dark:text-amber-400" />
            {t("erasure.sentOn", { date: formatDay(new Date(request.requestedAt)) })}
          </p>
          <p className="text-muted-foreground">{t("erasure.deadline", { date: formatDay(deadline) })}</p>
          {request.reason && (
            <p className="text-muted-foreground italic">{t("erasure.reason", { reason: request.reason })}</p>
          )}
          <div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                cancel();
                toast.success(t("erasure.cancelled"));
              }}
            >
              <Undo2 /> {t("erasure.cancel")}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button variant="destructive" onClick={() => setOpen(true)}>
            <Trash2 /> {t("erasure.request")}
          </Button>
        </div>
      )}

      <AlertDialog open={open} onOpenChange={close}>
        <AlertDialogContent>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!confirmed) return;
              submit(reason.trim());
              close(false);
              toast.success(t("erasure.sent"), {
                description: t("erasure.sentHint", { days: ERASURE_DELAY_DAYS }),
              });
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>{t("erasure.dialogTitle")}</AlertDialogTitle>
              <AlertDialogDescription>{t("erasure.dialogDescription")}</AlertDialogDescription>
            </AlertDialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="erasure-reason">{t("erasure.reasonLabel")}</Label>
              <Textarea
                id="erasure-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="erasure-confirm">
                {t("erasure.confirmBefore")} <span className="font-mono font-semibold">{confirmWord}</span>
              </Label>
              <Input
                id="erasure-confirm"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="off"
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel type="button">{t("common:actions.cancel")}</AlertDialogCancel>
              <Button type="submit" variant="destructive" disabled={!confirmed}>
                {t("erasure.submit")}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
