/**
 * Détection Factur-X simulée : imite un appel réseau (latence aléatoire) vers un service d'analyse.
 *
 * Une facture Factur-X est un PDF qui embarque un fichier XML « factur-x.xml » (ou « zugferd-invoice.xml »)
 * et le déclare dans ses métadonnées XMP (« urn:factur-x… »). Faute de vrai service, on cherche ces marqueurs
 * dans les octets du PDF (ou, pour un XML seul, la racine « CrossIndustryInvoice »). Pour la démonstration, un nom de fichier contenant « facturx » / « factur-x » suffit aussi.
 */

const MARKERS = /factur-x|zugferd/i;
const NAME_MARKER = /factur[-_ ]?x/i;
const XML_MARKERS = /CrossIndustryInvoice|factur-x|zugferd/i;

const delay = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export async function detectFacturX(file: File): Promise<boolean> {
  await delay(600 + Math.random() * 1200);

  if (NAME_MARKER.test(file.name)) return true;
  // Une facture électronique peut aussi arriver en XML seul (CII, Cross Industry Invoice) : on cherche sa racine.
  if (file.name.toLowerCase().endsWith(".xml")) return XML_MARKERS.test(await file.text());
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return false;

  // Les octets du PDF lus en latin-1 : les noms de fichiers joints et le XMP y sont en clair.
  const bytes = await file.arrayBuffer();
  return MARKERS.test(new TextDecoder("latin1").decode(bytes));
}
