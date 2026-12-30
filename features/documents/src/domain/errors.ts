import type { ConformityIssue } from "./conformity";

/**
 * Messages à traduire, sous forme d'identifiants (ADR 0009) : le domaine et le serveur ne produisent pas de texte pour
 * l'interface, ils désignent une clé de traduction et ses variables. Le navigateur les traduit dans la langue du profil.
 */

/** Variable d'un message : texte, nombre, ou autre message traduit à son tour (raison d'un refus…). */
export type MessageParam = string | number | MessageRef;

/** Clé de l'espace de noms « documents » (`serverErrors.fileNotFound`), ou d'un autre (`preview:split.errors.empty`). */
export interface MessageRef {
  key: string;
  params?: Record<string, MessageParam>;
}

/**
 * Codes des erreurs de l'API des fichiers (`serverErrors.<code>`), renvoyés avec le message français dans le corps
 * JSON (`{ error, code, params }`) : le message reste lisible si le code est inconnu du navigateur.
 */
export type ServerErrorCode =
  | "missingName"
  | "emptyName"
  | "nameTooLong"
  | "nameSlash"
  | "invalidName"
  | "invalidParent"
  | "targetNotFound"
  | "onlyFileQualified"
  | "invalidQualification"
  | "invalidQualificationField"
  | "invoiceFolderNotFound"
  | "fileNotFound"
  | "itemNotFound"
  | "notInTrash"
  | "invalidEmail"
  | "cannotPay"
  | "notInvoice"
  | "alreadyPaid"
  | "invalidPayment"
  | "forbidden"
  | "privateOnlyAdherent"
  | "baseExists"
  | "nameTaken"
  | "invalidId"
  | "rootNeedsBase"
  | "tooLarge"
  | "nonConforming"
  | "noFile"
  | "onlyPdfSplit"
  | "unreadablePdf"
  | "invalidSplit"
  | "guestReplaceOwn"
  | "guestDeleteOwn"
  | "guestRestoreOthers"
  | "guestPurge"
  | "crossSpaceMove"
  | "rootMoveNeedsBase"
  | "moveIntoSelf"
  | "moveNotAllowed"
  | "notAFile"
  | "internal"
  | "sessionRequired";

/** Raison d'un fichier non conforme (`domain/conformity.ts`), en message à traduire (`conformity.<code>`). */
export function conformityMessage(issue: ConformityIssue): MessageRef {
  switch (issue.code) {
    case "mismatch":
      return {
        key: "conformity.mismatch",
        params: { actual: { key: `conformity.kinds.${issue.actual}` }, ext: issue.ext },
      };
    case "invalid":
      return { key: "conformity.invalid", params: { expected: { key: `conformity.kinds.${issue.expected}` } } };
    default:
      return { key: `conformity.${issue.code}` };
  }
}
