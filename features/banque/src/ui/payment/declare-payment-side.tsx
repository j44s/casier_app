"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { localDay } from "@casier/core/dates";
import { Button } from "@casier/ui/components/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@casier/ui/components/input-group";
import { Label } from "@casier/ui/components/label";
import { Textarea } from "@casier/ui/components/textarea";
import { ToggleGroup, ToggleGroupItem } from "@casier/ui/components/toggle-group";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useBanque } from "../../application/use-banque";
import {
  COMMENT_MAX,
  type InvoiceSummary,
  type ManualDraft,
  manualDraft,
  type ManualError,
  type PaymentMeans,
  type PaymentRecord,
  directionContext,
  remainingOf,
  toManualRecord,
  validateManual,
} from "../../domain/payment";
import { useMoney } from "../use-money";
import { InvoiceSummaryCard } from "./invoice-summary";
import { SideFrame } from "./side-frame";

/**
 * Panneau « Déclarer un paiement » : un paiement fait en dehors de Casier (chèque, espèces, virement depuis la
 * banque…). Montant prérempli avec le reste à payer, paiement partiel possible. `onSubmit` enregistre le paiement sur
 * la facture (écran des fichiers) ; le panneau revient ensuite à la fiche.
 */
export function DeclarePaymentSide({
  invoice,
  onBack,
  onSubmit,
  onDirtyChange,
}: {
  invoice: InvoiceSummary;
  onBack: () => void;
  onSubmit: (payment: PaymentRecord) => Promise<unknown>;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const { t } = useTranslation("banque");
  const { money } = useMoney();
  const { settings } = useBanque();
  const today = localDay(new Date());
  const remaining = remainingOf(invoice);
  const context = directionContext(invoice);
  const [initial] = useState(() => manualDraft(invoice, today));
  const [draft, setDraft] = useState<ManualDraft>(initial);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const errors = validateManual(draft, remaining, today);
  const shown = tried ? errors : {};
  const dirty = draft.means !== "" || draft.comment !== "" || draft.amount !== initial.amount || draft.date !== today;

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  const set = (patch: Partial<ManualDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const message = (e: ManualError | undefined) =>
    e &&
    (e === "tooHigh"
      ? t("payment.errors.tooHigh", { context, max: money(remaining) })
      : e === "tooLong"
        ? t("payment.errors.tooLong", { max: COMMENT_MAX })
        : t(`payment.errors.${e}`));

  const submit = async () => {
    setTried(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      const record = toManualRecord(draft);
      await onSubmit(record);
      toast.success(t("payment.declare.done", { context, amount: money(record.amount) }));
      onDirtyChange?.(false);
      onBack();
    } catch {
      // Refusé : le message d'erreur est affiché par l'appelant ; la saisie reste en place.
    } finally {
      setSaving(false);
    }
  };

  return (
    <SideFrame
      title={t("payment.declare.title", { context })}
      onBack={onBack}
      backDisabled={saving}
      footer={
        <>
          <Button variant="outline" disabled={saving} onClick={onBack}>
            {t("payment.cancel")}
          </Button>
          <Button disabled={saving} onClick={() => void submit()}>
            {saving ? t("payment.declare.saving") : t("payment.declare.submit")}
          </Button>
        </>
      }
    >
      <InvoiceSummaryCard invoice={invoice} today={today} />

      <div className="grid grid-cols-2 gap-3">
        <div className="grid content-start gap-1.5">
          <Label htmlFor="pay-date">{t("payment.declare.date", { context })}</Label>
          <InputGroup>
            <InputGroupInput
              id="pay-date"
              type="date"
              max={today}
              value={draft.date}
              onChange={(e) => set({ date: e.target.value })}
              aria-invalid={shown.date ? true : undefined}
            />
            {draft.date && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" aria-label={t("payment.cancel")} onClick={() => set({ date: "" })}>
                  <X />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
          {shown.date && <p className="text-destructive text-xs">{message(shown.date)}</p>}
        </div>
        <div className="grid content-start gap-1.5">
          <Label htmlFor="pay-amount">
            {t("payment.declare.amount")} <span className="text-destructive">*</span>
          </Label>
          {/* Saisie « terminal de paiement » ; au plus le reste à payer (validateManual). */}
          <AmountInput
            id="pay-amount"
            value={draft.amount}
            onValueChange={(amount) => set({ amount })}
            aria-invalid={shown.amount ? true : undefined}
          />
          {shown.amount && <p className="text-destructive text-xs">{message(shown.amount)}</p>}
        </div>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">
          {t("payment.declare.means", { context })} <span className="text-destructive">*</span>
        </legend>
        <ToggleGroup
          variant="outline"
          size="sm"
          className="flex-wrap justify-start"
          value={draft.means ? [draft.means] : []}
          onValueChange={(v) => set({ means: (v[0] as PaymentMeans | undefined) ?? "" })}
        >
          {settings.means.map((m) => (
            <ToggleGroupItem
              key={m}
              value={m}
              className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary rounded-full px-3"
            >
              {t(`means.${m}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {shown.means && <p className="text-destructive text-xs">{message(shown.means)}</p>}
      </fieldset>

      <div className="grid gap-1.5">
        <Label htmlFor="pay-comment">{t("payment.declare.comment")}</Label>
        <Textarea
          id="pay-comment"
          rows={4}
          value={draft.comment}
          maxLength={COMMENT_MAX}
          onChange={(e) => set({ comment: e.target.value })}
        />
        <p className="text-muted-foreground text-right text-xs tabular-nums">
          {draft.comment.length}/{COMMENT_MAX}
        </p>
      </div>
    </SideFrame>
  );
}
