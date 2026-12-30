/**
 * Conformité d'un fichier à importer : son contenu doit correspondre à son extension. On lit le début (signature,
 * « magic number ») et la fin du fichier, pas tout le fichier. Partagé par le dépôt (avant l'envoi) et par le
 * serveur (à la réception), qui refusent la même chose.
 */

/** Octets lus au début et à la fin du fichier. */
export const PROBE_BYTES = 1024;

/** Nature d'un contenu, en identifiant (l'interface le traduit : `conformity.kinds.<id>`, « un PDF », « une image PNG »…). */
type ContentKind =
  | "pdf"
  | "png"
  | "jpeg"
  | "gif"
  | "webp"
  | "tiff"
  | "heic"
  | "zip"
  | "office"
  | "xml"
  | "video";

type Signature = { kind: ContentKind; test: (head: Uint8Array) => boolean };

const startsWith = (head: Uint8Array, bytes: number[], offset = 0) => bytes.every((b, i) => head[offset + i] === b);
/** Extension complète, en minuscules (`extension()` de format.ts sert à l'affichage : majuscules, 4 lettres). */
const extOf = (name: string) => (name.lastIndexOf(".") > 0 ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "");
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
const text = (bytes: Uint8Array) => String.fromCharCode(...bytes);

const PDF: Signature = { kind: "pdf", test: (h) => text(h).includes("%PDF-") };
const PNG: Signature = {
  kind: "png",
  test: (h) => startsWith(h, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
};
const JPEG: Signature = { kind: "jpeg", test: (h) => startsWith(h, [0xff, 0xd8, 0xff]) };
const GIF: Signature = {
  kind: "gif",
  test: (h) => startsWith(h, ascii("GIF87a")) || startsWith(h, ascii("GIF89a")),
};
const WEBP: Signature = {
  kind: "webp",
  test: (h) => startsWith(h, ascii("RIFF")) && startsWith(h, ascii("WEBP"), 8),
};
const TIFF: Signature = {
  kind: "tiff",
  test: (h) => startsWith(h, [0x49, 0x49, 0x2a, 0x00]) || startsWith(h, [0x4d, 0x4d, 0x00, 0x2a]),
};
const HEIC: Signature = { kind: "heic", test: (h) => startsWith(h, ascii("ftyp"), 4) };
/** Archive ZIP, et donc aussi les documents Office récents (docx, xlsx, pptx) et OpenDocument. */
const ZIP: Signature = {
  kind: "zip",
  test: (h) => startsWith(h, [0x50, 0x4b, 0x03, 0x04]) || startsWith(h, [0x50, 0x4b, 0x05, 0x06]),
};
/** Anciens documents Office (doc, xls, ppt). */
const OLE: Signature = {
  kind: "office",
  test: (h) => startsWith(h, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
};
/** XML : après un éventuel BOM UTF-8 et des espaces, le contenu commence par « < ». */
const XML: Signature = {
  kind: "xml",
  test: (h) => {
    const start = startsWith(h, [0xef, 0xbb, 0xbf]) ? 3 : 0;
    const first = text(h.subarray(start)).trimStart()[0];
    return first === "<" && !h.includes(0);
  },
};
const MP4: Signature = { kind: "video", test: (h) => startsWith(h, ascii("ftyp"), 4) };

const SIGNATURES: Record<string, Signature> = {
  pdf: PDF,
  png: PNG,
  jpg: JPEG,
  jpeg: JPEG,
  gif: GIF,
  webp: WEBP,
  tif: TIFF,
  tiff: TIFF,
  heic: HEIC,
  zip: ZIP,
  docx: ZIP,
  xlsx: ZIP,
  pptx: ZIP,
  odt: ZIP,
  ods: ZIP,
  doc: OLE,
  xls: OLE,
  ppt: OLE,
  xml: XML,
  mp4: MP4,
  mov: MP4,
};

/** Formats texte : un octet nul au début trahit un fichier binaire renommé. */
const TEXT_EXTENSIONS = new Set(["txt", "csv", "json", "md"]);

/** Ce que le contenu est vraiment, pour un message utile (« c'est en réalité une image PNG »). */
function actualKind(head: Uint8Array): ContentKind | undefined {
  return [PDF, PNG, JPEG, GIF, WEBP, TIFF, ZIP, OLE].find((s) => s.test(head))?.kind;
}

/**
 * Raison pour laquelle un fichier n'est pas conforme, en identifiant (l'interface la traduit : `conformity.<code>`) :
 * - `mismatch` : le contenu est d'une autre nature (`actual`) que son extension (`ext`) ;
 * - `invalid` : ce n'est pas un contenu valide de la nature attendue (`expected`) ;
 * - `truncatedPdf`, `truncatedXml` : fichier incomplet ou abîmé ; `binaryText` : binaire dans un format texte.
 */
export type ConformityIssue =
  | { code: "mismatch"; actual: ContentKind; ext: string }
  | { code: "invalid"; expected: ContentKind }
  | { code: "truncatedPdf" | "truncatedXml" | "binaryText" };

/**
 * Raison pour laquelle le fichier n'est pas conforme, ou `undefined`. `head` et `tail` : les `PROBE_BYTES` premiers
 * et derniers octets (le fichier entier s'il est plus petit). Une extension inconnue n'est pas vérifiée.
 */
export function conformityError(name: string, head: Uint8Array, tail: Uint8Array): ConformityIssue | undefined {
  const ext = extOf(name);
  const signature = SIGNATURES[ext];
  if (signature) {
    if (!signature.test(head)) {
      const actual = actualKind(head);
      return actual ? { code: "mismatch", actual, ext } : { code: "invalid", expected: signature.kind };
    }
    // Un PDF se termine par « %%EOF » : sinon il est tronqué (téléchargement ou copie interrompus).
    if (signature === PDF && !text(tail).includes("%%EOF")) return { code: "truncatedPdf" };
    // Un XML complet se termine par la fermeture de sa racine : « > ».
    if (signature === XML && !text(tail).trimEnd().endsWith(">")) return { code: "truncatedXml" };
    return undefined;
  }
  if (TEXT_EXTENSIONS.has(ext) && head.includes(0)) return { code: "binaryText" };
  return undefined;
}

/**
 * PDF protégé (chiffré) : son dictionnaire de fin (« trailer ») déclare « /Encrypt ». Il s'ouvre avec un mot de passe
 * ou des restrictions : ni l'aperçu ni la découpe ne pourront le lire.
 */
export function isProtectedPdf(name: string, head: Uint8Array, tail: Uint8Array): boolean {
  return extOf(name) === "pdf" && (text(tail).includes("/Encrypt") || text(head).includes("/Encrypt"));
}
