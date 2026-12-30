import { conformityError, isProtectedPdf, PROBE_BYTES } from "../domain/conformity";
import { conformityMessage } from "../domain/errors";
import { messageText } from "./messages";

/**
 * Lecture du début et de la fin d'un fichier avant import (`domain/conformity.ts`) : conformité du contenu
 * (`error`, raison du refus, traduite dans la langue de l'interface) et PDF protégé par mot de passe.
 */
export async function probeFile(file: File): Promise<{ error?: string; protectedPdf: boolean }> {
  const read = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());
  const [head, tail] = await Promise.all([
    read(file.slice(0, PROBE_BYTES)),
    read(file.slice(Math.max(0, file.size - PROBE_BYTES))),
  ]);
  const issue = conformityError(file.name, head, tail);
  return {
    error: issue && messageText(conformityMessage(issue)),
    protectedPdf: isProtectedPdf(file.name, head, tail),
  };
}
