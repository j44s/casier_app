"use client";

import { Download, FileArchive, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useCurrentAccount } from "@casier/account/lib/profile-store";
import { Button } from "@casier/ui/components/button";
import { Card } from "@casier/ui/components/card";
import { Progress } from "@casier/ui/components/progress";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { downloadBlob } from "@casier/ui/lib/download";

import { buildExport } from "../application/build-export";
import type { ExportProgress } from "../domain/export";

/** Export de toutes ses données en ZIP (droit d'accès et à la portabilité). */
export function ExportCard() {
  const { t } = useTranslation(["donnees-personnelles", "common"]);
  const locale = useLocale();
  const account = useCurrentAccount();
  const [progress, setProgress] = useState<ExportProgress | null>(null);

  const start = async () => {
    setProgress({ step: "preparing", done: 0, total: 1 });
    try {
      const { blob, fileName, files, skipped } = await buildExport(account, locale, setProgress);
      downloadBlob(blob, fileName);
      toast.success(t("export.ready"), {
        description: [
          fileName,
          t("export.files", { count: files }),
          ...(skipped.length ? [t("export.skipped", { count: skipped.length })] : []),
        ].join(" · "),
      });
    } catch (err) {
      toast.error(t("export.failed"), { description: (err as Error).message });
    } finally {
      setProgress(null);
    }
  };

  return (
    <Card className="gap-4 px-5 py-5">
      <div className="flex items-start gap-3">
        <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-lg">
          <FileArchive className="size-5" />
        </span>
        <div className="grid gap-1">
          <h2 className="font-semibold">{t("export.title")}</h2>
          <p className="text-muted-foreground text-sm">{t("export.description")}</p>
        </div>
      </div>
      <p className="text-muted-foreground text-xs">{t("export.excluded")}</p>
      {progress ? (
        <div className="grid gap-2" role="status">
          <Progress value={progress.total ? (progress.done / progress.total) * 100 : null} />
          <p className="text-muted-foreground truncate text-xs">
            {t(`export.steps.${progress.step}`, { file: progress.file ?? "" })}
          </p>
        </div>
      ) : null}
      <div>
        <Button onClick={() => void start()} disabled={progress !== null}>
          {progress ? <LoaderCircle className="animate-spin" /> : <Download />}
          {progress ? t("export.preparing") : t("export.download")}
        </Button>
      </div>
    </Card>
  );
}
