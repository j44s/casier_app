/**
 * Mesure d'une image dans le navigateur : dimensions et luminance moyenne (0 noir – 255 blanc), calculée sur une
 * version réduite à 32 × 32. `null` si l'image ne se décode pas ou si le navigateur ne sait pas le faire.
 */
export async function measureImage(file: Blob): Promise<{ width: number; height: number; luminance: number } | null> {
  if (typeof createImageBitmap !== "function") return null;
  const bitmap = await createImageBitmap(file);
  try {
    const size = 32;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
    return { width: bitmap.width, height: bitmap.height, luminance: sum / (size * size) };
  } finally {
    bitmap.close();
  }
}
