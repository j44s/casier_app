/* Fichier généré par scripts/widgets.mjs (npm run widgets) à partir des fiches *.widget.tsx : ne pas modifier. */
import { type WidgetDefinition, widgetOf } from "@casier/ui/widgets/define-widget";

import purchases from "@casier/achats/ui/widgets/purchases.widget";
import news from "@casier/actualites/ui/widgets/news.widget";
import bankAccounts from "@casier/banque/ui/widgets/bank-accounts.widget";
import toSort from "@casier/documents/ui/widgets/to-sort.widget";
import invoicesToApprove from "@casier/factures/ui/widgets/invoices-to-approve.widget";
import informationsInformationsWidgets from "@casier/informations/ui/widgets/informations.widget";
import cashJournal from "@casier/journal-caisse/ui/widgets/cash-journal.widget";
import deliverablesToValidate from "@casier/livrables/ui/widgets/deliverables-to-validate.widget";
import releases from "@casier/nouveautes/ui/widgets/releases.widget";
import sales from "@casier/ventes/ui/widgets/sales.widget";

/** Widgets de l'accueil par identifiant ; `ns` : espace de noms de leurs textes (`widgets.<id>.name`, `.description`). */
export const WIDGETS = {
  purchases: { ...widgetOf(purchases, "purchases"), ns: "achats" },
  news: { ...widgetOf(news, "news"), ns: "actualites" },
  bankAccounts: { ...widgetOf(bankAccounts, "bankAccounts"), ns: "banque" },
  toSort: { ...widgetOf(toSort, "toSort"), ns: "documents" },
  invoicesToApprove: { ...widgetOf(invoicesToApprove, "invoicesToApprove"), ns: "factures" },
  banner: { ...widgetOf(informationsInformationsWidgets, "banner"), ns: "informations" },
  security: { ...widgetOf(informationsInformationsWidgets, "security"), ns: "informations" },
  cashJournal: { ...widgetOf(cashJournal, "cashJournal"), ns: "journal-caisse" },
  deliverablesToValidate: { ...widgetOf(deliverablesToValidate, "deliverablesToValidate"), ns: "livrables" },
  releases: { ...widgetOf(releases, "releases"), ns: "nouveautes" },
  sales: { ...widgetOf(sales, "sales"), ns: "ventes" },
} satisfies Record<string, WidgetDefinition & { ns: string }>;

export type WidgetId = keyof typeof WIDGETS;
