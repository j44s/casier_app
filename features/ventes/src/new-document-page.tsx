"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { useTiers } from "@casier/tiers/application/use-tiers";
import { useQuotes } from "@casier/devis/application/use-quotes";
import { QuoteEditor } from "@casier/devis/ui/quote-editor";
import type { InvoiceSeed } from "@casier/factures/domain/invoice-conditions";
import { CreditEditor } from "@casier/factures/ui/credit-editor";
import { InvoiceEditor } from "@casier/factures/ui/invoice-editor";
import { PageStack } from "@casier/ui/components/page-stack";

import { useSalesRights } from "./application/use-sales-rights";
import { SALES_ROUTES } from "./routes";

/** Types de document que l'écran sait créer (segment de l'adresse : /ventes/<type>). */
type NewDocumentKind = "devis" | "facture" | "avoir";

/** Paramètres de l'adresse : `id` (brouillon), `facture` (avoir depuis une facture), `devis` (facture d'un devis). */
type Params = { id: string | null; facture: string | null; devis: string | null };

/**
 * Générateur d'un document de vente (routes /ventes/<type>) : l'écran choisit le module (devis, factures),
 * lui passe les droits de son service (`devis` ou `factures`), les adresses de retour et, pour « Facturer » un devis, le point de départ de la facture (le
 * module factures ne dépend pas des devis).
 */
export default function NewDocumentPage({ kind }: { kind: NewDocumentKind }) {
  const router = useRouter();
  // Devis : service « devis » ; facture et avoir : service « factures ».
  const service = kind === "devis" ? "devis" : "factures";
  const rights = useSalesRights(service);
  // Sans le droit de lire ce type de document, retour à l'écran Ventes.
  useEffect(() => {
    if (!rights.read) router.replace(SALES_ROUTES.list);
  }, [rights.read, router]);
  const company = useCurrentCompany();
  const { quotes } = useQuotes();
  const { byId } = useTiers("client");
  // Lu après l'hydratation (pas de useSearchParams : la page reste statique) ; `null` tant qu'il n'est pas lu.
  const [params, setParams] = useState<Params | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setParams({ id: q.get("id"), facture: q.get("facture"), devis: q.get("devis") });
  }, []);

  const quote = params?.devis ? quotes.find((q) => q.id === params.devis) : undefined;
  const seed: InvoiceSeed | undefined = quote && {
    sourceNumber: quote.number,
    customer: quote.content?.customer ?? byId.get(quote.clientId) ?? null,
    lines: quote.content?.lines ?? [],
    globalDiscount: quote.content?.globalDiscount ?? "",
    paymentMethod: quote.content?.conditions.paymentMethod,
    deliveryAddress: quote.content?.conditions.otherDeliveryAddress
      ? quote.content.conditions.deliveryAddress
      : undefined,
  };
  // Facture d'un devis : attendre que les devis soient lus (le point de départ ne sert qu'à la création).
  const waiting = !rights.read || !params || (kind === "facture" && params.devis !== null && quotes.length === 0);
  const key = `${company.id}-${params?.id}-${params?.facture}-${params?.devis}`;

  return (
    // Fond légèrement grisé : le document (feuille blanche du facturier) s'en détache.
    <PageStack className="bg-muted/50 dark:bg-muted/20 pb-0 md:rounded-b-xl">
      {!waiting && params && kind === "devis" && (
        <QuoteEditor
          key={key}
          rights={rights}
          draftId={params.id}
          backHref={SALES_ROUTES.list}
          onDone={() => router.push(SALES_ROUTES.list)}
        />
      )}
      {!waiting && params && kind === "facture" && (
        <InvoiceEditor
          key={key}
          rights={rights}
          draftId={params.id}
          seed={seed}
          backHref={SALES_ROUTES.invoices}
          onDone={() => router.push(SALES_ROUTES.invoices)}
        />
      )}
      {!waiting && params && kind === "avoir" && (
        <CreditEditor
          key={key}
          rights={rights}
          draftId={params.id}
          originId={params.facture}
          backHref={SALES_ROUTES.invoices}
          onDone={() => router.push(SALES_ROUTES.invoices)}
        />
      )}
    </PageStack>
  );
}
