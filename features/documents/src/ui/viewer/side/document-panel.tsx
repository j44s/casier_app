"use client";

import { Activity, Info, Mail } from "lucide-react";
import { useCallback, useState } from "react";

import { useServices } from "@casier/account/lib/access-store";
import type { InvoiceSummary, PaymentRecord } from "@casier/banque/domain/payment";
import { BridgePaymentSide } from "@casier/banque/ui/payment/bridge-payment-side";
import { DeclarePaymentSide } from "@casier/banque/ui/payment/declare-payment-side";
import { localDay } from "@casier/core/dates";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useAddPayment } from "../../../application/use-activity";
import { useItems } from "../../../application/use-items";
import type { Item } from "../../../domain/item";
import { canReceivePayment, paidAmount } from "../../../domain/qualification";
import { QualificationPanel } from "./qualification-panel";
import { ActivityTab } from "./activity-tab";
import { EmailTab } from "./email-tab";
import { InfoTab, type InfoSection, type PaymentAction, SECTION_FOCUS } from "./info-tab";

const PANEL_TABS = ["info", "email", "activity"] as const;
export type PanelTab = (typeof PANEL_TABS)[number];
const TAB_ICONS = { info: Info, email: Mail, activity: Activity } as const;

/**
 * Panneau latéral du viewer (docs/adr/0008) :
 * - pendant le dépôt (`stage="deposit"`), le formulaire de qualification, comme avant ;
 * - sinon, trois onglets sur toute la hauteur : Informations (fiche en lecture seule), Email, Activités.
 *   « Modifier » remplace les onglets par le formulaire, qui y ramène à l'enregistrement ou à l'annulation.
 *   « Payer » et « Déclarer un paiement » (facture à payer, droit `banque.update`) les remplacent par les panneaux de
 *   @casier/banque, qui y ramènent une fois le paiement enregistré (docs/adr/0012).
 * L'onglet actif est gardé par le viewer d'un fichier à l'autre (`tab`, `onTabChange`).
 */
export function DocumentPanel({
  item,
  editable,
  stage,
  tab,
  onTabChange,
  onDirtyChange,
}: {
  item: Item;
  editable: boolean;
  stage: "deposit" | "browse";
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { t } = useTranslation("documents");
  const { can } = useServices();
  const { map } = useItems();
  // Mode « Modifier » : `section` ouvre le formulaire sur la section choisie de la fiche.
  const [editing, setEditing] = useState<{ section?: InfoSection } | null>(null);
  const [paying, setPaying] = useState<PaymentAction | null>(null);
  const addPayment = useAddPayment(item.id);
  const record = useCallback((p: PaymentRecord) => addPayment(p), [addPayment]);
  const back = useCallback(() => {
    onDirtyChange(false);
    setPaying(null);
  }, [onDirtyChange]);
  const payable =
    editable && !item.trashedAt && can("banque", "update") && canReceivePayment(item, localDay(new Date()));

  const invoice = item.qualification?.invoice;
  if (paying && invoice) {
    const summary: InvoiceSummary = {
      id: item.id,
      name: item.name,
      party: map.get(invoice.folderId)?.name ?? item.name,
      number: invoice.number,
      total: invoice.amount,
      paid: paidAmount(item),
      issuedAt: item.qualification!.date,
      dueAt: invoice.dueDate,
      direction: item.qualification!.type === "facture-client" ? "receivable" : "payable",
    };
    return paying === "pay" ? (
      <BridgePaymentSide invoice={summary} onBack={back} onPaid={record} onDirtyChange={onDirtyChange} />
    ) : (
      <DeclarePaymentSide invoice={summary} onBack={back} onSubmit={record} onDirtyChange={onDirtyChange} />
    );
  }

  if (stage === "deposit" || editing) {
    return (
      <QualificationPanel
        item={item}
        editable={editable}
        onDirtyChange={onDirtyChange}
        onBack={stage === "browse" ? () => setEditing(null) : undefined}
        focus={editing?.section && SECTION_FOCUS[editing.section]}
      />
    );
  }

  return (
    <aside
      aria-label={t("panel.label")}
      className="bg-background text-foreground flex h-full min-h-0 w-full flex-col sm:border-l"
    >
      <Tabs
        value={tab}
        onValueChange={(v) => onTabChange(v as PanelTab)}
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <TabsList variant="line" className="h-auto w-full shrink-0 justify-stretch gap-0 rounded-none border-b p-0">
          {PANEL_TABS.map((id) => {
            const Icon = TAB_ICONS[id];
            return (
              <TabsTrigger key={id} value={id} className="h-12 flex-1 rounded-none">
                <Icon /> {t(`panel.tabs.${id}`)}
              </TabsTrigger>
            );
          })}
        </TabsList>
        {/* Les trois onglets restent montés : un email en cours de saisie survit à un passage par « Activités ». */}
        {PANEL_TABS.map((id) => (
          <TabsContent key={id} value={id} keepMounted className="min-h-0 flex-1 overflow-y-auto data-hidden:hidden">
            {id === "info" && (
              <InfoTab
                item={item}
                editable={editable && !item.trashedAt}
                onEdit={(section) => setEditing({ section })}
                onPay={payable ? setPaying : undefined}
              />
            )}
            {id === "email" && <EmailTab item={item} />}
            {id === "activity" && <ActivityTab item={item} />}
          </TabsContent>
        ))}
      </Tabs>
    </aside>
  );
}
