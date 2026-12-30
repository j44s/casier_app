/*
 * Lecture des pages d'un PDF dans le navigateur (pdf.js), pour les miniatures de l'écran de découpe. pdf.js est chargé
 * à la demande (il ne fonctionne pas côté serveur) et décode les PDF dans un worker, hors du fil de l'interface.
 * Le JavaScript embarqué dans un PDF n'est jamais exécuté : pas de couche de scripts, et pdf.js 6 n'utilise plus `eval`
 * (version ≥ 6.2.108 obligatoire, faille GHSA-hq66-cqwq-w95j dans les précédentes).
 */
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";

let lib: Promise<typeof import("pdfjs-dist")> | null = null;

function pdfjs() {
  lib ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    return m;
  });
  return lib;
}

/** Page dessinée : image à la résolution de l'écran, et sa taille d'affichage (px CSS). */
export interface RenderedPage {
  bitmap: HTMLCanvasElement;
  width: number;
  height: number;
}

type Box = { width: number; height: number };

/** PDF ouvert : nombre de pages et rendu des pages, avec un cache des rendus récents. */
export interface PdfPages {
  pageCount: number;
  /**
   * Dessine la page `index` (à partir de 0) hors de l'écran, le plus grand possible dans le cadre `box` (px CSS) sans
   * la déformer, tournée de `rotation` degrés en plus de sa rotation propre. L'appelant recopie l'image d'un coup :
   * pas de canvas vide le temps du rendu. `cancel` interrompt un rendu devenu inutile.
   */
  render: (index: number, box: Box, rotation: number) => { done: Promise<RenderedPage>; cancel: () => void };
  /** Rendu déjà en cache pour ces paramètres (affichage immédiat, sans attente), sinon null. */
  cached: (index: number, box: Box, rotation: number) => RenderedPage | null;
  destroy: () => void;
}

/** Nombre de rendus gardés en mémoire (miniatures et aperçus récents). */
const CACHE_SIZE = 80;

export async function openPdf(url: string): Promise<PdfPages> {
  const { getDocument } = await pdfjs();
  const loading = getDocument({ url, enableXfa: false });
  const doc: PDFDocumentProxy = await loading.promise;
  const cache = new Map<string, RenderedPage>();
  const keyOf = (index: number, box: Box, rotation: number) =>
    `${index}:${rotation}:${Math.round(box.width)}x${Math.round(box.height)}:${window.devicePixelRatio || 1}`;

  return {
    pageCount: doc.numPages,
    cached(index, box, rotation) {
      const key = keyOf(index, box, rotation);
      const hit = cache.get(key);
      if (!hit) return null;
      cache.delete(key); // remis en tête : le moins récemment utilisé part en premier
      cache.set(key, hit);
      return hit;
    },
    render(index, box, rotation) {
      let task: RenderTask | null = null;
      let cancelled = false;
      const done = doc.getPage(index + 1).then(async (page) => {
        if (cancelled) throw new Error("Rendu annulé");
        const angle = (page.rotate + rotation) % 360;
        const base = page.getViewport({ scale: 1, rotation: angle });
        const ratio = window.devicePixelRatio || 1;
        const fit = Math.min(box.width / base.width, box.height / base.height);
        const viewport = page.getViewport({ scale: fit * ratio, rotation: angle });
        const bitmap = document.createElement("canvas");
        bitmap.width = Math.floor(viewport.width);
        bitmap.height = Math.floor(viewport.height);
        task = page.render({ canvas: bitmap, viewport });
        await task.promise;
        const rendered = { bitmap, width: Math.floor(base.width * fit), height: Math.floor(base.height * fit) };
        cache.set(keyOf(index, box, rotation), rendered);
        if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value!);
        return rendered;
      });
      return {
        done,
        cancel: () => {
          cancelled = true;
          task?.cancel();
        },
      };
    },
    destroy: () => {
      cache.clear();
      void loading.destroy();
    },
  };
}
