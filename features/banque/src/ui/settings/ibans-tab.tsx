"use client";

import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { formatIban, isValidIban, maskIban } from "@casier/core/iban";
import { Button } from "@casier/ui/components/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@casier/ui/components/dialog";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useBanque } from "../../application/use-banque";
import { IbanInput } from "../iban-input";
import { useMoney } from "../use-money";

/** IBAN des fournisseurs : masqués par défaut, ajout avec contrôle de la clé, suppression. */
export function IbansTab({ canEdit }: { canEdit: boolean }) {
  const { t } = useTranslation("banque");
  const { when } = useMoney();
  const { ibans, saveIban, removeIban } = useBanque();
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set());
  const [adding, setAdding] = useState(false);
  const [party, setParty] = useState("");
  const [iban, setIban] = useState("");
  const [tried, setTried] = useState(false);
  const ibanOk = isValidIban(iban);

  const toggle = (id: string) =>
    setShown((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const save = () => {
    setTried(true);
    if (!party.trim() || !ibanOk) return;
    saveIban(party, iban);
    toast.success(t("settings.ibans.saved", { party: party.trim() }));
    setAdding(false);
  };

  return (
    <section className="grid gap-4">
      <div className="flex justify-end">
        {canEdit && (
          <Button
            onClick={() => {
              setParty("");
              setIban("");
              setTried(false);
              setAdding(true);
            }}
          >
            <Plus /> {t("settings.ibans.add")}
          </Button>
        )}
      </div>
      {ibans.length === 0 ? (
        <p className="text-muted-foreground rounded-xl border border-dashed py-12 text-center text-sm">
          {t("settings.ibans.empty")}
        </p>
      ) : (
        <ul className="bg-card divide-y rounded-xl border">
          {[...ibans]
            .sort((a, b) => a.party.localeCompare(b.party))
            .map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="min-w-40 flex-1">
                  <span className="block font-medium">{i.party}</span>
                  <span className="text-muted-foreground text-xs">
                    {t("settings.ibans.addedAt", { when: when(i.addedAt) })}
                  </span>
                </span>
                <code className="text-sm tracking-wide">{shown.has(i.id) ? formatIban(i.iban) : maskIban(i.iban)}</code>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={shown.has(i.id) ? t("settings.ibans.hide") : t("settings.ibans.show")}
                  title={shown.has(i.id) ? t("settings.ibans.hide") : t("settings.ibans.show")}
                  onClick={() => toggle(i.id)}
                >
                  {shown.has(i.id) ? <EyeOff /> : <Eye />}
                </Button>
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("settings.ibans.remove")}
                    title={t("settings.ibans.remove")}
                    className="text-destructive"
                    onClick={() => {
                      removeIban(i.id);
                      toast.success(t("settings.ibans.removed", { party: i.party }));
                    }}
                  >
                    <Trash2 />
                  </Button>
                )}
              </li>
            ))}
        </ul>
      )}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("settings.ibans.dialogTitle")}</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div className="grid gap-1.5">
              <Label htmlFor="iban-party">{t("settings.ibans.party")}</Label>
              <Input
                id="iban-party"
                value={party}
                onChange={(e) => setParty(e.target.value)}
                aria-invalid={(tried && !party.trim()) || undefined}
              />
              {tried && !party.trim() && <p className="text-destructive text-xs">{t("payment.errors.required")}</p>}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="iban-value">{t("settings.ibans.iban")}</Label>
              <IbanInput id="iban-value" value={iban} onChange={setIban} invalid={tried && !ibanOk} />
              {tried && !ibanOk && <p className="text-destructive text-xs">{t("payment.bridge.ibanInvalid")}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdding(false)}>
                {t("payment.cancel")}
              </Button>
              <Button type="submit">{t("payment.bridge.saveIban")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
