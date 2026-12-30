import { errorResponse } from "../http";
import { getItem, openFile } from "../storage";
import { currentViewer } from "../viewer";

type Ctx = { params: Promise<{ id: string }> };

/** Types affichables directement dans le navigateur sans risque d'exécuter du code. */
const INLINE_SAFE =
  /^(image\/(png|jpe?g|gif|webp|avif|bmp)|video\/|audio\/|application\/pdf|text\/plain|text\/csv|text\/markdown|application\/json)/;

function contentDisposition(kind: "inline" | "attachment", name: string) {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

/**
 * GET /api/files/:id            → affichage dans le navigateur (aperçu)
 * GET /api/files/:id?download=1 → téléchargement
 * Gère l'en-tête Range pour la lecture des vidéos et de l'audio.
 */
export async function GET(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const download = new URL(req.url).searchParams.get("download") === "1";
    const viewer = await currentViewer();
    const item = await getItem(id, viewer);
    const safe = INLINE_SAFE.test(item.mime);
    const headers = new Headers({
      "Content-Type": safe ? item.mime : "application/octet-stream",
      "Content-Disposition": contentDisposition(download || !safe ? "attachment" : "inline", item.name),
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=0, must-revalidate",
    });
    // Le lecteur PDF des navigateurs refuse de s'afficher dans un document « sandbox ».
    if (item.mime !== "application/pdf") {
      headers.set("Content-Security-Policy", "sandbox; default-src 'none'; img-src 'self'; media-src 'self'");
    }

    const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
    if (range && (range[1] || range[2])) {
      const total = item.size;
      let start = range[1] ? Number(range[1]) : Math.max(0, total - Number(range[2]));
      let end = range[1] && range[2] ? Number(range[2]) : total - 1;
      end = Math.min(end, total - 1);
      start = Math.max(0, start);
      if (start > end || start >= total) {
        headers.set("Content-Range", `bytes */${total}`);
        return new Response(null, { status: 416, headers });
      }
      const { stream } = await openFile(id, viewer, { start, end });
      headers.set("Content-Range", `bytes ${start}-${end}/${total}`);
      headers.set("Content-Length", String(end - start + 1));
      return new Response(stream, { status: 206, headers });
    }

    const { stream, size } = await openFile(id, viewer);
    headers.set("Content-Length", String(size));
    return new Response(stream, { headers });
  } catch (err) {
    return errorResponse(err);
  }
}
