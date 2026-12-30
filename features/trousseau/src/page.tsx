"use client";

import { Lock, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@casier/ui/components/alert-dialog";
import { Button } from "@casier/ui/components/button";
import { PageStack } from "@casier/ui/components/page-stack";
import { useCurrentAccount, useProfile } from "@casier/account/lib/profile-store";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useVault } from "./application/use-vault";
import type { VaultEntry } from "./domain/entry";
import { reusedIds } from "./domain/password";
import { EntrySheet, type SheetState } from "./ui/entry-sheet";
import { VaultGate } from "./ui/vault-gate";
import { VaultTable } from "./ui/vault-table";

export default function TrousseauPage() {
  const account = useCurrentAccount();
  const { profile } = useProfile();

  return (
    <PageStack>
      <div className="grid page-container grid-cols-1 gap-6 py-8">
        {/* Le trousseau (code, session, contenu) est propre à chaque compte. */}
        <VaultGate key={account.id} accountId={account.id} email={profile.email} header={<TrousseauHeader />}>
          {({ timer, lock }) => <VaultContent accountId={account.id} timer={timer} onLock={lock} />}
        </VaultGate>
      </div>
    </PageStack>
  );
}

function TrousseauHeader({ actions }: { actions?: React.ReactNode }) {
  const { t } = useTranslation("trousseau");
  return (
    <>
      <h1 className="sr-only">{t("page.title")}</h1>
      {actions && <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div>}
    </>
  );
}

function VaultContent({ accountId, timer, onLock }: { accountId: string; timer: React.ReactNode; onLock: () => void }) {
  const { t } = useTranslation(["trousseau", "common"]);
  const { entries, add, update, remove } = useVault(accountId);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [confirm, setConfirm] = useState<VaultEntry | null>(null);
  const reused = useMemo(() => reusedIds(entries ?? []), [entries]);

  const doDelete = (entry: VaultEntry) => {
    const undo = remove(entry.id);
    setSheet(null);
    toast.success(t("page.deleted", { site: entry.site }), {
      action: { label: t("common:actions.cancel"), onClick: undo },
    });
  };

  return (
    <>
      <TrousseauHeader
        actions={
          <>
            {timer}
            <Button variant="outline" onClick={onLock}>
              <Lock /> {t("page.lock")}
            </Button>
            <Button onClick={() => setSheet({ kind: "create" })}>
              <Plus /> {t("page.add")}
            </Button>
          </>
        }
      />

      {entries ? (
        <VaultTable
          entries={entries}
          reused={reused}
          onOpen={(entry) => setSheet({ kind: "view", entry })}
          onEdit={(entry) => setSheet({ kind: "edit", entry })}
          onDelete={setConfirm}
        />
      ) : (
        <div className="bg-muted h-96 animate-pulse rounded-xl" aria-busy="true" aria-label={t("page.loading")} />
      )}

      <EntrySheet
        state={sheet}
        onStateChange={setSheet}
        reused={reused}
        firmName={t("page.firmName")}
        onCreate={(draft) => {
          const entry = add(draft);
          setSheet({ kind: "view", entry });
          toast.success(t("page.added"), { description: entry.site });
        }}
        onUpdate={(entry, draft) => {
          update(entry.id, draft);
          setSheet({ kind: "view", entry: { ...entry, ...draft, updatedAt: Date.now() } });
          toast.success(t("page.updated"), { description: draft.site });
        }}
        onDelete={setConfirm}
      />

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("page.confirmTitle", { site: confirm?.site ?? "" })}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.shareOwners || confirm?.shareFirm ? t("page.confirmShared") : t("page.confirmPersonal")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common:actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (confirm) doDelete(confirm);
                setConfirm(null);
              }}
            >
              {t("common:actions.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
