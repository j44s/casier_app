/** Adresses de l'écran Ventes et de ses générateurs (passées aux modules, qui ne connaissent pas les routes). */
export const SALES_ROUTES = {
  list: "/ventes",
  invoices: "/ventes#factures",
  /** Factures à encaisser (filtre d'état choisi à l'ouverture ; voir `INVOICE_STATES`). */
  invoicesToCollect: "/ventes?etat=a-encaisser#factures",
  newQuote: "/ventes/devis",
  newInvoice: "/ventes/facture",
  newCredit: "/ventes/avoir",
} as const;

/** Filtre d'état de l'onglet Factures choisi par l'adresse (`?etat=…`), en français dans l'URL. */
export const INVOICE_STATES = { "a-encaisser": "pending", payees: "paid", refusees: "refused" } as const;
