/*
 * Domaine des e-mails : types, dossiers, libellés et formats d'affichage.
 * Code pur : ni React, ni navigateur, ni données de démonstration.
 */

export type FolderId = "inbox" | "sent" | "archive" | "spam" | "trash";

export type Person = { name: string; email: string };

export type EmailAttachment = { name: string; size: number; type: string };

export type Email = {
  id: string;
  folder: FolderId;
  from: Person;
  to: Person[];
  subject: string;
  body: string;
  at: string;
  read: boolean;
  starred: boolean;
  /** Identifiants de libellés (voir `Label`). */
  labels: string[];
  attachments: EmailAttachment[];
};

export type Label = { id: string; name: string; hue: number };

/** Teintes proposées pour les libellés (OKLCH). */
export const LABEL_HUES = [264, 220, 175, 145, 75, 35, 350, 300];

export const DEFAULT_LABELS: Label[] = [
  { id: "cabinet", name: "Cabinet", hue: 264 },
  { id: "factures", name: "Factures", hue: 35 },
  { id: "fiscal", name: "Fiscal", hue: 350 },
  { id: "social", name: "Social et paie", hue: 175 },
  { id: "banque", name: "Banque", hue: 220 },
];

/** Taille d'une pièce jointe dans l'unité qui convient (l'interface la met en forme dans sa langue). */
type SizeUnit = "b" | "kb" | "mb";
export const sizeOf = (bytes: number): { value: number; unit: SizeUnit } =>
  bytes < 1024
    ? { value: bytes, unit: "b" }
    : bytes < 1024 * 1024
      ? { value: Math.round(bytes / 1024), unit: "kb" }
      : { value: Math.round((bytes / 1024 / 1024) * 10) / 10, unit: "mb" };

/** Premier fragment du texte, sur une ligne, pour l'aperçu dans la liste. */
export const snippetOf = (body: string) => body.replace(/\s+/g, " ").trim();
