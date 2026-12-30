"use client";

import { Checkbox } from "@casier/ui/components/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Switch } from "@casier/ui/components/switch";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useBanque } from "../../application/use-banque";
import { payableAccounts } from "../../domain/bank";
import { PAYMENT_MEANS, type PaymentMeans } from "../../domain/payment";

/** Réglages des paiements : compte par défaut, moyens proposés à la déclaration, rapprochement automatique. */
export function PaymentsTab({ canEdit }: { canEdit: boolean }) {
  const { t } = useTranslation("banque");
  const { accounts, settings, updateSettings } = useBanque();
  const payable = payableAccounts(accounts);
  const items = [
    { value: "", label: t("settings.payments.none") },
    ...payable.map((a) => ({ value: a.id, label: `${a.name} · •• ${a.last4}` })),
  ];
  const toggleMeans = (m: PaymentMeans, on: boolean) => {
    const next = on ? [...settings.means, m] : settings.means.filter((x) => x !== m);
    // Au moins un moyen reste proposé.
    if (next.length) updateSettings({ means: PAYMENT_MEANS.filter((x) => next.includes(x)) });
  };

  return (
    <div className="grid max-w-2xl gap-6">
      <section className="bg-card grid gap-3 rounded-xl border p-4">
        <div>
          <h2 className="font-semibold">{t("settings.payments.defaultAccount")}</h2>
          <p className="text-muted-foreground text-sm">{t("settings.payments.defaultAccountHint")}</p>
        </div>
        <Select
          items={items}
          value={settings.defaultAccountId ?? ""}
          disabled={!canEdit}
          onValueChange={(v) => updateSettings({ defaultAccountId: v || undefined })}
        >
          <SelectTrigger className="w-full sm:w-80" aria-label={t("settings.payments.defaultAccount")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {items.map((i) => (
              <SelectItem key={i.value} value={i.value}>
                {i.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      <section className="bg-card grid gap-3 rounded-xl border p-4">
        <div>
          <h2 className="font-semibold">{t("settings.payments.means")}</h2>
          <p className="text-muted-foreground text-sm">{t("settings.payments.meansHint")}</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {PAYMENT_MEANS.map((m) => (
            <label key={m} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={settings.means.includes(m)}
                disabled={!canEdit}
                onCheckedChange={(on) => toggleMeans(m, on)}
              />
              {t(`means.${m}`)}
            </label>
          ))}
        </div>
      </section>

      <label className="bg-card flex items-center justify-between gap-4 rounded-xl border p-4">
        <span>
          <span className="block font-semibold">{t("settings.payments.autoMatch")}</span>
          <span className="text-muted-foreground text-sm">{t("settings.payments.autoMatchHint")}</span>
        </span>
        <Switch
          checked={settings.autoMatch}
          disabled={!canEdit}
          onCheckedChange={(autoMatch) => updateSettings({ autoMatch })}
        />
      </label>
    </div>
  );
}
