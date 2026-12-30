"use client";

import { ArrowLeft, ArrowRight, Lock } from "lucide-react";
import Link from "next/link";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

type LockedEntryViewProps = {
  dateLabel: string;
  registerId: string;
  registerName: string;
  blockedBy: string;
  blockedByLabel: string;
  embedded: boolean;
  onSelectDate?: (nextDate: string, nextRegisterId?: string) => void;
};

/** État affiché lorsqu'une caisse est verrouillée par une journée antérieure non clôturée. */
export function LockedEntryView({
  dateLabel,
  registerId,
  registerName,
  blockedBy,
  blockedByLabel,
  embedded,
  onSelectDate,
}: LockedEntryViewProps) {
  const { t } = useTranslation("journal-caisse");
  return (
    <div className="grid gap-6">
      {!embedded && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("entry.back")}
            nativeButton={false}
            render={<Link href="/journal-caisse" />}
          >
            <ArrowLeft />
          </Button>
          <h1 className="text-2xl font-semibold">{t("entry.title", { date: dateLabel })}</h1>
          <span className="text-muted-foreground ml-auto text-sm">{registerName}</span>
        </div>
      )}

      <div className="bg-card/50 grid min-h-[26rem] place-content-center justify-items-center gap-5 rounded-2xl border border-dashed px-6 py-16 text-center">
        <span className="bg-muted text-muted-foreground grid size-16 place-items-center rounded-2xl">
          <Lock className="size-7" aria-hidden />
        </span>
        <div className="grid max-w-md gap-1.5">
          <h2 className="text-xl font-semibold">{t("entry.lockedTitle")}</h2>
          <p className="text-muted-foreground text-sm">
            {t("entry.lockedDescription", { date: blockedByLabel, register: registerName })}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {onSelectDate ? (
            <Button onClick={() => onSelectDate(blockedBy, registerId)}>
              <span>{t("entry.openBlockingDay", { date: blockedByLabel })}</span>
              <ArrowRight />
            </Button>
          ) : (
            <Button
              nativeButton={false}
              render={
                <Link href={`/journal-caisse/saisie?date=${blockedBy}&caisse=${encodeURIComponent(registerId)}`} />
              }
            >
              <span>{t("entry.openBlockingDay", { date: blockedByLabel })}</span>
              <ArrowRight />
            </Button>
          )}
          <Button variant="outline" nativeButton={false} render={<Link href="/journal-caisse" />}>
            {t("entry.openingModal.backToCalendar")}
          </Button>
        </div>
      </div>
    </div>
  );
}
