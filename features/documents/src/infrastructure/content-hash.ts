/**
 * Empreinte SHA-256 du contenu d'un fichier, calculée dans le navigateur (Web Crypto), en hexadécimal : la même que
 * celle que le serveur enregistre dans `Item.hash`. `null` quand Web Crypto n'est pas disponible (page servie en
 * HTTP hors de localhost) : la détection des doublons est alors simplement ignorée.
 */
export async function hashFile(file: Blob): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null;
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
