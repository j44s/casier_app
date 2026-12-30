"use client";

import { useCallback, useState } from "react";

import { localDay } from "@casier/core/dates";

import type { InvoiceSummary, PaymentRecord } from "../domain/payment";
import { bridgeExecute, bridgeRedirect, DEMO_SCA_CODE } from "../infrastructure/banque-repository";

import { useBanque } from "./use-banque";

export { DEMO_SCA_CODE };

/** Étape du virement : saisie, redirection vers la banque, authentification forte, exécution, terminé. */
export type BridgeStep = "form" | "redirect" | "sca" | "processing" | "done";

interface BridgeOrder {
  accountId: string;
  amount: number;
  motif: string;
  iban: string;
}

/**
 * Virement initié par Bridge (simulé) : redirection vers la banque, code d'authentification forte, puis exécution.
 * À la fin, le débit apparaît sur le compte (rapproché de la facture si le réglage est actif) et `onPaid` reçoit le
 * paiement à enregistrer sur la facture.
 */
export function useBridgePayment(invoice: InvoiceSummary, onPaid: (p: PaymentRecord) => Promise<unknown> | void) {
  const { addTransaction, settings } = useBanque();
  const [step, setStep] = useState<BridgeStep>("form");
  const [order, setOrder] = useState<BridgeOrder | null>(null);
  const [scaError, setScaError] = useState(false);

  const start = useCallback(async (o: BridgeOrder) => {
    setOrder(o);
    setStep("redirect");
    await bridgeRedirect();
    setStep("sca");
  }, []);

  const confirm = useCallback(
    async (code: string) => {
      if (!order) return;
      if (code !== DEMO_SCA_CODE) {
        setScaError(true);
        return;
      }
      setScaError(false);
      setStep("processing");
      await bridgeExecute();
      const date = localDay(new Date());
      try {
        await onPaid({ date, amount: order.amount, means: "virement", via: "bridge", comment: order.motif });
      } catch {
        // Paiement refusé par l'enregistrement de la facture (message affiché par l'appelant) : retour à la saisie.
        setStep("form");
        return;
      }
      addTransaction({
        id: crypto.randomUUID(),
        accountId: order.accountId,
        date,
        label: `VIR SEPA A ${invoice.party.toUpperCase()} ${order.motif.toUpperCase()}`,
        amount: -order.amount,
        means: "virement",
        category: "fournisseur",
        ...(settings.autoMatch && { match: { documentId: invoice.id, name: invoice.name } }),
      });
      setStep("done");
    },
    [order, invoice, settings.autoMatch, addTransaction, onPaid],
  );

  const cancel = useCallback(() => {
    setStep("form");
    setScaError(false);
  }, []);

  return { step, order, scaError, start, confirm, cancel };
}
