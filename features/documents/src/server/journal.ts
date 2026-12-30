import "server-only";

import { readFile, rename, writeFile } from "node:fs/promises";

/**
 * Journal JSON sur disque, du plus récent au plus ancien, limité à `max` entrées. Les écritures sont sérialisées et
 * atomiques (fichier temporaire puis renommage), comme l'index. Utilisé par la corbeille et par l'activité des fichiers.
 */
export function createJournal<T>(file: string, max: number, label: string) {
  let queue: Promise<unknown> = Promise.resolve();

  async function read(): Promise<T[]> {
    try {
      return JSON.parse(await readFile(file, "utf8")) as T[];
    } catch {
      return [];
    }
  }

  return {
    /** Ajoute des entrées en tête (la dernière du tableau devient la plus récente). */
    log(entries: T[]): Promise<unknown> {
      if (!entries.length) return queue;
      queue = queue
        .then(async () => {
          const next = [...entries.slice().reverse(), ...(await read())].slice(0, max);
          const tmp = `${file}.${process.pid}.tmp`;
          await writeFile(tmp, JSON.stringify(next, null, 2));
          await rename(tmp, file);
        })
        .catch((err) => console.error(`${label} :`, err));
      return queue;
    },
    /** Toutes les entrées, une fois les écritures en cours terminées. */
    async list(): Promise<T[]> {
      await queue;
      return read();
    },
  };
}
