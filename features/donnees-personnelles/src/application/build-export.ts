import { localDay } from "@casier/core/dates";
import type { DemoAccount } from "@casier/core/demo-accounts";
import { formatList, i18n, intlLocale, type Locale } from "@casier/core/i18n";
import { createZip, type ZipEntry } from "@casier/core/zip";
import { documentsApi as api, fileUrl } from "@casier/documents/application/use-items";
import type { Item } from "@casier/documents/domain/item";
import { pathTo } from "@casier/documents/domain/tree";

import { type ExportProgress, safeName } from "../domain/export";
import type {} from "../i18n/messages";
import { readBrowserData } from "../infrastructure/browser-data";

const json = (value: unknown) => JSON.stringify(value, null, 2);

/**
 * Contenu de LISEZMOI.txt, dans la langue de l'interface. Les noms de dossiers et de fichiers de l'archive restent
 * fixes (`compte/`, `donnees/`, `documents/`), quelle que soit la langue.
 */
function readmeOf(
  locale: Locale,
  account: { firstName: string; lastName: string; email: string },
  now: Date,
  documents: number,
  skipped: string[],
) {
  const t = i18n.getFixedT(locale, "donnees-personnelles");
  return [
    t("readme.title"),
    "",
    t("readme.account", { name: `${account.firstName} ${account.lastName}`, email: account.email }),
    t("readme.date", { date: now.toLocaleString(intlLocale(locale)) }),
    "",
    t("readme.contents"),
    t("readme.accountFolder"),
    t("readme.dataFolder"),
    t("readme.documentsFolder", { count: documents }),
    "",
    t("readme.excluded"),
    ...(skipped.length ? ["", t("readme.skipped", { files: formatList(locale, skipped) })] : []),
    "",
  ].join("\n");
}

/**
 * Export de toutes les données d'un compte, en ZIP (voir domain/export.ts) :
 * - compte et profil (sans mot de passe) ;
 * - données enregistrées dans le navigateur pour ce compte (préférences, messagerie, droits…) ;
 * - documents accessibles, avec leur arborescence, et leur index.
 */
export async function buildExport(
  account: DemoAccount,
  locale: Locale,
  onProgress: (p: ExportProgress) => void,
): Promise<{ blob: Blob; fileName: string; files: number; skipped: string[] }> {
  const now = new Date();
  const entries: ZipEntry[] = [];
  const skipped: string[] = [];

  /* ---------- compte ---------- */
  onProgress({ step: "account", done: 0, total: 1 });
  const { password: _password, ...accountInfo } = account;
  entries.push({ name: "compte/compte.json", data: json(accountInfo) });

  /* ---------- données du navigateur ---------- */
  for (const { key, value } of readBrowserData(account.id)) {
    entries.push({ name: `donnees/${key.replace(/^casier\./, "")}.json`, data: json(value) });
  }

  /* ---------- documents ---------- */
  onProgress({ step: "listing", done: 0, total: 1 });
  const items = await api.list();
  const map = new Map(items.map((it) => [it.id, it]));
  const files = items.filter((it): it is Item => it.type === "file" && !it.trashedAt);
  const pathOf = (it: Item) =>
    [
      it.space === "private" ? "prives" : "partages",
      ...pathTo(map, it.parentId).map((p) => safeName(p.name)),
      safeName(it.name),
    ]
      .filter(Boolean)
      .join("/");

  const used = new Set<string>();
  const index: { chemin: string; taille: number; type: string; modifie: string }[] = [];
  for (let i = 0; i < files.length; i++) {
    const it = files[i]!;
    onProgress({ step: "documents", file: it.name, done: i, total: files.length });
    // Deux fichiers au même chemin : « nom (2) ».
    let path = `documents/${pathOf(it)}`;
    for (let n = 2; used.has(path); n++) path = `documents/${pathOf(it)} (${n})`;
    used.add(path);
    try {
      const res = await fetch(fileUrl(it.id, true));
      if (!res.ok) throw new Error(String(res.status));
      entries.push({ name: path, data: new Uint8Array(await res.arrayBuffer()), date: new Date(it.updatedAt) });
      index.push({
        chemin: path,
        taille: it.size,
        type: it.mime,
        modifie: new Date(it.updatedAt).toISOString(),
      });
    } catch {
      skipped.push(it.name);
    }
  }
  entries.push({ name: "documents/index.json", data: json(index) });

  /* ---------- lisez-moi ---------- */
  entries.unshift({ name: "LISEZMOI.txt", data: readmeOf(locale, account, now, index.length, skipped) });

  onProgress({ step: "archiving", done: files.length, total: files.length });
  const zip = createZip(entries);
  const day = localDay(now);
  return {
    blob: new Blob([zip], { type: "application/zip" }),
    fileName: `casier-mes-donnees-${account.id}-${day}.zip`,
    files: index.length,
    skipped,
  };
}
