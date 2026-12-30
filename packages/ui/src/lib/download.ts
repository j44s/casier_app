/**
 * Fait télécharger un contenu produit dans le navigateur (export, fichier texte) sous le nom `fileName`. L'adresse
 * temporaire est libérée un peu plus tard (certains navigateurs lisent le blob après le clic).
 */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
