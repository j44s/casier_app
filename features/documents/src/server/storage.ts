import "server-only";

import { createHash, randomUUID } from "node:crypto";

import { degrees, PDFDocument } from "pdf-lib";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, open, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";

import { type FolderBase, FOLDER_BASES, isFolderBase } from "../domain/folder-types";
import { INBOX_NAME } from "../domain/inbox";
import { DEMO_ACCOUNTS } from "@casier/core/demo-accounts";
import { type DocSpace, spaceOf } from "../domain/private-folder";
import {
  expiresAt,
  type RestoreOutcome,
  type RestoreResult,
  type TrashAction,
  type TrashEntry,
  type TrashEvent,
  type TrashOrigin,
} from "../domain/trash";
import { conformityError, PROBE_BYTES, type ConformityIssue } from "../domain/conformity";
import { conformityMessage, type MessageParam, type ServerErrorCode } from "../domain/errors";
import { canMoveInto, nameKey } from "../domain/tree";
import type { InvoicePayment, Item, ItemPatch } from "../domain/item";
import { parsePlan, partName, SplitPlanError, type SplitPlan } from "@casier/preview/domain/split";
import {
  INVOICE_BASE,
  invoiceFolders,
  paidAmount,
  type Qualification,
  COMMENT_MAX,
  type QualificationDraft,
  QualificationError,
  sanitizeQualification,
} from "../domain/qualification";
import { type Activity, type ActivityInput, qualificationActivities, withDeposit } from "../domain/activity";
import { EMAIL_MESSAGE_MAX, EMAIL_SUBJECT_MAX, parseEmail } from "../domain/email";
import { parsePaymentRecord } from "@casier/banque/domain/payment";
import { localDay } from "@casier/core/dates";
import { createJournal } from "./journal";
import type { Viewer } from "./viewer";

/**
 * Stockage sur disque :
 *   STORAGE_DIR/index.json   → liste des éléments (métadonnées)
 *   STORAGE_DIR/files/<id>   → contenu de chaque fichier
 *   STORAGE_DIR/journal.json → historique de la corbeille
 *   STORAGE_DIR/activity.json → activité des fichiers (onglet « Activités » du viewer)
 */
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR ?? "./storage");
const FILES = path.join(ROOT, "files");
const INDEX = path.join(ROOT, "index.json");
/** Journal de la corbeille (suppressions, restaurations, effacements), du plus récent au plus ancien. */
const JOURNAL = path.join(ROOT, "journal.json");
const JOURNAL_MAX = 1000;
const ACTIVITY = path.join(ROOT, "activity.json");
const ACTIVITY_MAX = 5000;

const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_MB ?? 200) * 1024 * 1024;

/**
 * Erreur de l'API, renvoyée en JSON par `errorResponse` : `message` en français (repli), `code` et `params` pour que
 * le navigateur la traduise (`serverErrors.<code>` de l'espace « documents », ADR 0009).
 */
export class StorageError extends Error {
  constructor(
    message: string,
    public status = 400,
    public code?: ServerErrorCode,
    public params?: Record<string, MessageParam>,
  ) {
    super(message);
  }
}

/* ---------- index en mémoire + écriture sérialisée ---------- */

let cache: Map<string, Item> | null = null;
/** Date de modification d'index.json connue du cache, pour relire l'index s'il est changé de l'extérieur (script de démo…). */
let cacheMtime = 0;
let queue: Promise<unknown> = Promise.resolve();

const indexMtime = () =>
  stat(INDEX).then(
    (s) => s.mtimeMs,
    () => 0,
  );

async function load(): Promise<Map<string, Item>> {
  if (cache && (await indexMtime()) === cacheMtime) return cache;
  await mkdir(FILES, { recursive: true });
  try {
    const raw = JSON.parse(await readFile(INDEX, "utf8")) as Item[];
    cache = new Map(raw.map((it) => [it.id, it]));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    cache = new Map();
  }
  cacheMtime = await indexMtime();
  const migrated = migrateLegacyPrivateFolder(cache);
  const { removed: expired, events } = purgeExpired(cache);
  // Fichiers restés à la racine (anciennes données, script…) → « Documents à classer » de leur espace.
  const hashed = await addMissingHashes(cache);
  if (fileOrphans(cache) || migrated || expired.length || hashed) await persist(cache);
  void removeFiles(expired);
  void logEvents(events);
  return cache;
}

/** Empreinte SHA-256 (hexadécimal) d'un contenu, comparée à l'import pour repérer les doublons. */
const sha256 = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");

async function hashOnDisk(id: string): Promise<string> {
  const hash = createHash("sha256");
  await pipeline(createReadStream(filePath(id)), hash);
  return hash.digest("hex");
}

/** Début et fin du fichier écrit, passés à `conformityError`. */
async function conformityOnDisk(file: string, size: number, name: string): Promise<ConformityIssue | undefined> {
  const handle = await open(file, "r");
  try {
    const read = async (position: number) => {
      const length = Math.min(PROBE_BYTES, size);
      const buffer = new Uint8Array(length);
      await handle.read(buffer, 0, length, position);
      return buffer;
    };
    return conformityError(name, await read(0), await read(Math.max(0, size - PROBE_BYTES)));
  } finally {
    await handle.close();
  }
}

/** Anciennes données sans empreinte : calculée une fois depuis le disque. */
async function addMissingHashes(items: Map<string, Item>): Promise<boolean> {
  const missing = [...items.values()].filter((it) => it.type === "file" && !it.hash);
  await Promise.all(
    missing.map(async (it) => {
      const hash = await hashOnDisk(it.id).catch(() => undefined);
      if (hash) items.set(it.id, { ...it, hash });
    }),
  );
  return missing.length > 0;
}

/** Efface du disque le contenu des fichiers retirés de l'index. */
async function removeFiles(removed: Item[]) {
  await Promise.all(removed.filter((x) => x.type === "file").map((x) => rm(filePath(x.id), { force: true })));
}

async function persist(items: Map<string, Item>) {
  const tmp = `${INDEX}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify([...items.values()], null, 2));
  await rename(tmp, INDEX); // écriture atomique
  cacheMtime = await indexMtime();
}

/** Exécute les modifications une par une pour éviter les écritures concurrentes. */
function mutate<T>(fn: (items: Map<string, Item>) => Promise<T> | T): Promise<T> {
  const run = queue.then(async () => {
    const items = await load();
    const result = await fn(items);
    await persist(items);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

/* ---------- règles ---------- */

function cleanName(name: unknown): string {
  if (typeof name !== "string") throw new StorageError("Nom manquant", 400, "missingName");
  const n = [...name.normalize("NFC")]
    .filter((ch) => ch.charCodeAt(0) >= 32)
    .join("")
    .trim();
  if (!n) throw new StorageError("Le nom ne peut pas être vide", 400, "emptyName");
  if (n.length > 255) throw new StorageError("Le nom dépasse 255 caractères", 400, "nameTooLong", { max: 255 });
  if (/[\\/]/.test(n)) throw new StorageError("Le nom ne peut pas contenir / ou \\", 400, "nameSlash");
  if (n === "." || n === "..") throw new StorageError("Nom invalide", 400, "invalidName");
  return n;
}

/**
 * Éléments d'un même emplacement. À la racine, chaque espace (partagé, privé) a ses propres éléments :
 * `space` ne sert qu'à départager les racines.
 */
function siblings(items: Map<string, Item>, parentId: string | null, space: DocSpace, exceptId?: string) {
  // Les éléments à la corbeille ne comptent plus : leur nom ou leur base redevient libre.
  return [...items.values()].filter(
    (it) =>
      it.parentId === parentId && it.id !== exceptId && !it.trashedAt && (parentId !== null || spaceOf(it) === space),
  );
}

/** « rapport.pdf » → « rapport (2).pdf » si le nom existe déjà dans le dossier. */
function uniqueName(
  items: Map<string, Item>,
  parentId: string | null,
  space: DocSpace,
  name: string,
  exceptId?: string,
) {
  const taken = new Set(siblings(items, parentId, space, exceptId).map((s) => s.name.toLowerCase()));
  if (!taken.has(name.toLowerCase())) return name;
  const dot = name.lastIndexOf(".");
  const [base, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
  for (let i = 2; ; i++) {
    const candidate = `${base} (${i})${ext}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
}

function assertFolder(items: Map<string, Item>, parentId: string | null) {
  if (parentId === null) return;
  const p = items.get(parentId);
  if (!p || p.type !== "folder" || !isLive(items, p.id))
    throw new StorageError("Dossier de destination introuvable", 404, "targetNotFound");
}

/** Champ du brouillon → libellé du formulaire (`fields.<clé>`), quand leurs noms diffèrent. */
const QUALIFICATION_FIELD_KEYS: Partial<Record<keyof QualificationDraft, string>> = {
  baseName: "name",
  folderId: "folder",
  invoiceNumber: "number",
};

/**
 * Qualification reçue du viewer : mêmes règles que le formulaire (`sanitizeQualification`), sur un fichier seulement,
 * avec un dossier de tiers existant, de la bonne base et du même espace pour une facture.
 */
function checkQualification(items: Map<string, Item>, file: Item, raw: unknown): Qualification {
  if (file.type !== "file") throw new StorageError("Seul un fichier peut être qualifié", 400, "onlyFileQualified");
  let q: Qualification;
  try {
    q = sanitizeQualification(raw, file.name);
  } catch (err) {
    if (!(err instanceof QualificationError)) throw err;
    const reason = { key: `qualification.errors.${err.code}`, params: { max: COMMENT_MAX } };
    if (!err.field) throw new StorageError("Qualification invalide", 400, "invalidQualification", { reason });
    throw new StorageError(`Qualification invalide (${err.field})`, 400, "invalidQualificationField", {
      field: { key: `fields.${QUALIFICATION_FIELD_KEYS[err.field] ?? err.field}` },
      reason,
    });
  }
  if (q.invoice) {
    const base = INVOICE_BASE[q.type];
    const ok =
      base && invoiceFolders([...items.values()], file, base).folders.some((f) => f.id === q.invoice!.folderId);
    if (!ok || !isLive(items, q.invoice.folderId))
      throw new StorageError("Dossier concerné introuvable", 404, "invoiceFolderNotFound");
  }
  return q;
}

/* ---------- corbeille ---------- */

/** Vrai si l'élément n'est ni à la corbeille ni dans un dossier qui y est. */
function isLive(items: Map<string, Item>, id: string | null): boolean {
  let cur = id ? items.get(id) : undefined;
  for (let depth = 0; cur && depth < 100; depth++) {
    if (cur.trashedAt) return false;
    cur = cur.parentId ? items.get(cur.parentId) : undefined;
  }
  return true;
}

/** Chemin des dossiers parents (de la racine de l'espace au parent direct). */
function originOf(items: Map<string, Item>, parentId: string | null): TrashOrigin[] {
  const out: TrashOrigin[] = [];
  let cur = parentId ? items.get(parentId) : undefined;
  for (let depth = 0; cur && depth < 100; depth++) {
    out.unshift({ name: cur.name, ...(cur.folderType ? { folderType: cur.folderType } : {}) });
    cur = cur.parentId ? items.get(cur.parentId) : undefined;
  }
  return out;
}

/** Retire définitivement de l'index les éléments à la corbeille depuis plus de TRASH_DAYS jours. */
function purgeExpired(items: Map<string, Item>): { removed: Item[]; events: TrashEvent[] } {
  const now = Date.now();
  const removed: Item[] = [];
  const events: TrashEvent[] = [];
  for (const it of Array.from(items.values())) {
    if (!it.trashedAt || expiresAt(it.trashedAt) > now || !items.has(it.id)) continue;
    events.push(eventFor(items, it, "expire"));
    for (const x of [it, ...descendants(items, it.id)]) {
      items.delete(x.id);
      removed.push(x);
    }
  }
  return { removed, events };
}

/* ---------- journal de la corbeille ---------- */

const trashJournal = createJournal<TrashEvent>(JOURNAL, JOURNAL_MAX, "Journal de la corbeille");

/** Ajoute des événements en tête du journal de la corbeille. */
const logEvents = (events: TrashEvent[]) => trashJournal.log(events);

/** Événement du journal pour un élément (à construire avant de le retirer de l'index). */
function eventFor(
  items: Map<string, Item>,
  it: Item,
  action: TrashAction,
  extra: Pick<TrashEvent, "by" | "location" | "outcome" | "reason"> = {},
): TrashEvent {
  const fromPath = (action === "trash" ? originOf(items, it.parentId) : (it.trashedFrom ?? [])).map((o) => o.name);
  const fileCount =
    it.type === "file" ? 1 : descendants(items, it.id).filter((d) => d.type === "file" && !d.trashedAt).length;
  return {
    id: randomUUID(),
    at: Date.now(),
    action,
    itemId: it.id,
    name: it.name,
    itemType: it.type,
    mime: it.mime,
    space: spaceOf(it),
    fromPath,
    fileCount,
    ...extra,
    ...(extra.by ? { byName: accountName(extra.by) } : {}),
  };
}

/** Historique de la corbeille d'un espace, du plus récent au plus ancien. */
export async function listTrashHistory(space: DocSpace, viewer: Viewer): Promise<TrashEvent[]> {
  if (space === "private" && !viewer.canSeePrivate) return [];
  await queue;
  return (await trashJournal.list()).filter((e) => e.space === space);
}

/* ---------- activité des fichiers ---------- */

const activityJournal = createJournal<Activity>(ACTIVITY, ACTIVITY_MAX, "Activité des fichiers");

/**
 * Enregistre des activités d'un fichier (les dossiers n'ont pas de journal) et les renvoie. L'écriture est mise en
 * file : attendre `written` seulement quand la réponse en dépend.
 */
function logActivity(it: Item, by: string | undefined, inputs: ActivityInput[]) {
  const at = Date.now();
  const entries =
    it.type === "file"
      ? inputs.map((input) => ({ ...input, id: randomUUID(), itemId: it.id, at, ...(by ? { by } : {}) }) as Activity)
      : [];
  return { entries, written: activityJournal.log(entries) };
}

/** Chemin d'un dossier : noms depuis la racine de l'espace. */
const pathNames = (items: Map<string, Item>, parentId: string | null) => originOf(items, parentId).map((o) => o.name);

/** Activité d'un fichier visible par `viewer` (corbeille comprise), de la plus récente à la plus ancienne. */
export async function listActivity(id: string, viewer: Viewer): Promise<Activity[]> {
  await queue;
  const it = (await load()).get(id);
  if (!it || it.type !== "file") throw new StorageError("Fichier introuvable", 404, "fileNotFound");
  assertCanSee(it, viewer);
  return withDeposit(await activityJournal.list(), it).map((a) => (a.by ? { ...a, byName: accountName(a.by) } : a));
}

/**
 * Envoi d'un fichier par email (simulé : rien ne part, l'envoi est seulement journalisé). Il suffit de pouvoir lire le
 * fichier ; un fichier de la corbeille ne s'envoie pas.
 */
export async function sendEmail(id: string, raw: unknown, viewer: Viewer): Promise<Activity> {
  await queue;
  const items = await load();
  const it = items.get(id);
  if (!it || it.type !== "file" || !isLive(items, id))
    throw new StorageError("Fichier introuvable", 404, "fileNotFound");
  assertCanSee(it, viewer);
  let draft;
  try {
    draft = parseEmail(raw);
  } catch (err) {
    const code = (err as Error).message;
    throw new StorageError(`Email invalide (${code})`, 400, "invalidEmail", {
      reason: {
        key: `email.errors.${code}`,
        params: { max: code === "subjectTooLong" ? EMAIL_SUBJECT_MAX : EMAIL_MESSAGE_MAX },
      },
    });
  }
  const input: ActivityInput = { kind: "emailed", to: draft.to, subject: draft.subject, attachment: draft.attachment };
  const { entries, written } = logActivity(it, viewer.accountId, [input]);
  await written;
  return { ...entries[0]!, byName: accountName(viewer.accountId) };
}

/**
 * Enregistre un paiement sur une facture (déclaré à la main, ou virement Bridge) : vérifié avec les règles de
 * `@casier/banque` pour le reste à payer ; la facture devient « payée » (date de paiement) quand les paiements couvrent
 * son montant. Journal : `paid`, avec le montant, le moyen et l'origine.
 */
export function addPayment(id: string, raw: unknown, viewer: Viewer): Promise<Item> {
  return mutate((items) => {
    const it = items.get(id);
    if (!it || it.type !== "file" || !isLive(items, id))
      throw new StorageError("Fichier introuvable", 404, "fileNotFound");
    assertCanSee(it, viewer);
    assertAction(viewer, "update", "updateFiles");
    if (!viewer.bankActions.includes("update"))
      throw new StorageError("Votre compte n’a pas le droit de payer des factures", 403, "cannotPay");
    const q = it.qualification;
    const invoice = q?.invoice;
    if (!q || !invoice || invoice.kind !== "facture")
      throw new StorageError("Ce document n’est pas une facture", 400, "notInvoice");
    const paid = paidAmount(it);
    const remaining = Math.round((invoice.amount - paid) * 100) / 100;
    if (invoice.paymentDate || remaining <= 0)
      throw new StorageError("Cette facture est déjà payée", 409, "alreadyPaid");
    let record;
    try {
      record = parsePaymentRecord(raw, remaining, localDay(new Date()));
    } catch (err) {
      const field = (err as Error).message;
      throw new StorageError(`Paiement invalide (${field})`, 400, "invalidPayment", {
        field: { key: `serverErrors.paymentFields.${field}` },
      });
    }
    const payment: InvoicePayment = { ...record, id: randomUUID(), at: Date.now(), by: viewer.accountId };
    const next: Item = { ...it, payments: [...(it.payments ?? []), payment], updatedAt: Date.now() };
    if (paid + record.amount >= invoice.amount - 0.001)
      next.qualification = { ...q, invoice: { ...invoice, paymentDate: record.date } };
    items.set(id, next);
    void logActivity(next, viewer.accountId, [
      { kind: "paid", date: record.date, amount: record.amount, means: record.means, via: record.via },
    ]).written;
    return next;
  });
}

const accountName = (id?: string) => {
  const a = DEMO_ACCOUNTS.find((x) => x.id === id);
  return a ? `${a.firstName} ${a.lastName}` : "Inconnu";
};

const isGuest = (viewer: Viewer) => viewer.role === "invite";

function descendants(items: Map<string, Item>, id: string): Item[] {
  const out: Item[] = [];
  for (const it of items.values()) {
    if (it.parentId === id) {
      out.push(it);
      if (it.type === "folder") out.push(...descendants(items, it.id));
    }
  }
  return out;
}

/** Identifiant du dossier « Documents à classer » de l'espace (créé à sa racine s'il n'existe pas). */
function inboxId(items: Map<string, Item>, space: DocSpace): string {
  const found = [...items.values()].find(
    (it) =>
      it.type === "folder" && it.parentId === null && it.name === INBOX_NAME && spaceOf(it) === space && !it.trashedAt,
  );
  if (found) return found.id;
  const now = Date.now();
  const inbox: Item = {
    id: randomUUID(),
    type: "folder",
    name: INBOX_NAME,
    parentId: null,
    size: 0,
    mime: "",
    ...(space === "private" ? { space } : {}),
    createdAt: now,
    updatedAt: now,
  };
  items.set(inbox.id, inbox);
  return inbox.id;
}

/** Range dans « Documents à classer » les fichiers restés à la racine. Renvoie vrai si quelque chose a bougé. */
function fileOrphans(items: Map<string, Item>): boolean {
  const orphans = [...items.values()].filter((it) => it.type === "file" && it.parentId === null);
  if (!orphans.length) return false;
  for (const it of orphans) {
    const space = spaceOf(it);
    const inbox = inboxId(items, space);
    items.set(it.id, { ...it, parentId: inbox, name: uniqueName(items, inbox, space, it.name, it.id) });
  }
  return true;
}

/* ---------- espace privé ---------- */

/** Applique l'espace `space` à un élément et à tout son contenu. */
function setTreeSpace(items: Map<string, Item>, id: string, space: DocSpace) {
  for (const it of [items.get(id), ...descendants(items, id)]) {
    if (!it) continue;
    const next: Item = { ...it };
    if (space === "private") next.space = "private";
    else delete next.space;
    items.set(it.id, next);
  }
}

/**
 * Ancienne version : un unique « Dossier privé » à la racine (`private: true`).
 * Son contenu devient la racine de l'espace privé, puis le dossier disparaît.
 */
function migrateLegacyPrivateFolder(items: Map<string, Item>): boolean {
  const legacy = [...items.values()].filter((it) => (it as { private?: boolean }).private);
  for (const old of legacy) {
    for (const child of [...items.values()].filter((it) => it.parentId === old.id)) {
      setTreeSpace(items, child.id, "private");
      const moved = items.get(child.id)!;
      items.set(child.id, { ...moved, parentId: null, name: uniqueName(items, null, "private", moved.name, child.id) });
    }
    items.delete(old.id);
  }
  return legacy.length > 0;
}

/** Élément de l'espace privé demandé par un autre rôle : on répond « introuvable » pour ne rien révéler. */
function assertCanSee(it: Item, viewer: Viewer) {
  if (!viewer.canSeePrivate && spaceOf(it) === "private")
    throw new StorageError("Élément introuvable", 404, "itemNotFound");
}

/** Action sur les fichiers hors du périmètre du rôle (invité : lecture seule) : refusée, même par l'API. */
/** Ce que l'action refusée devait faire (`serverErrors.actions.<id>`) ; en français pour le message de repli. */
const ACTION_TEXT = {
  updateFiles: "modifier des fichiers",
  createOrImport: "créer ou importer des fichiers",
  createDocuments: "créer des documents",
  replaceDocument: "remplacer un document",
  renameOrMove: "renommer ou déplacer des fichiers",
  deleteFiles: "supprimer des fichiers",
  manageTrash: "gérer la corbeille",
} as const;

function assertAction(viewer: Viewer, action: "create" | "update" | "delete", what: keyof typeof ACTION_TEXT) {
  if (!viewer.documentActions.includes(action))
    throw new StorageError(`Votre compte n’a pas le droit de ${ACTION_TEXT[what]}`, 403, "forbidden", {
      action: { key: `serverErrors.actions.${what}` },
    });
}

function assertCanWrite(space: DocSpace, viewer: Viewer) {
  assertAction(viewer, "create", "createOrImport");
  if (space === "private" && !viewer.canSeePrivate)
    throw new StorageError(
      "Seul l’adhérent peut ajouter des fichiers dans ses fichiers privés",
      403,
      "privateOnlyAdherent",
    );
}

/** Espace d'un emplacement : celui du dossier parent, ou `space` à la racine. */
function spaceAt(items: Map<string, Item>, parentId: string | null, space: DocSpace): DocSpace {
  const parent = parentId ? items.get(parentId) : undefined;
  return parent ? spaceOf(parent) : space;
}

/** Base du dossier racine qui contient `parentId` : tout sous-dossier hérite de la base de sa racine. */
function rootType(items: Map<string, Item>, parentId: string | null): FolderBase | undefined {
  let cur = parentId ? items.get(parentId) : undefined;
  for (let depth = 0; cur?.parentId && depth < 100; depth++) cur = items.get(cur.parentId);
  return cur?.folderType;
}

/** Applique la base `type` à un dossier et à tous ses sous-dossiers. */
function setTreeType(items: Map<string, Item>, id: string, type: FolderBase | undefined) {
  for (const it of [items.get(id), ...descendants(items, id)]) {
    if (!it || it.type !== "folder") continue;
    const next: Item = { ...it };
    if (type) next.folderType = type;
    else delete next.folderType;
    items.set(it.id, next);
  }
}

/** Une seule arborescence par base et par espace : refuse une deuxième racine « banque », par exemple. */
function assertBaseFree(items: Map<string, Item>, base: FolderBase, space: DocSpace, exceptId?: string) {
  const taken = siblings(items, null, space, exceptId).some((it) => it.type === "folder" && it.folderType === base);
  if (taken)
    throw new StorageError(`Un dossier racine de base « ${base} » existe déjà`, 409, "baseExists", {
      base: { key: `serverErrors.bases.${base}` },
    });
}

/** Refuse un nom déjà pris dans le dossier (création de dossier, renommage). */
function assertFreeName(
  items: Map<string, Item>,
  parentId: string | null,
  space: DocSpace,
  name: string,
  exceptId?: string,
) {
  const key = nameKey(name);
  if (siblings(items, parentId, space, exceptId).some((s) => nameKey(s.name) === key))
    throw new StorageError(`Un élément « ${name} » existe déjà à cet emplacement`, 409, "nameTaken", { name });
}

function filePath(id: string) {
  // Les identifiants sont générés par nous (UUID) ; on vérifie quand même.
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new StorageError("Identifiant invalide", 400, "invalidId");
  return path.join(FILES, id);
}

/* ---------- API publique ---------- */

/** Tous les éléments visibles par `viewer` : l'espace privé n'est envoyé qu'à l'adhérent. */
export async function listItems(viewer: Viewer): Promise<Item[]> {
  await queue;
  const items = await load();
  return [...items.values()].filter(
    (it) => (viewer.canSeePrivate || spaceOf(it) !== "private") && isLive(items, it.id),
  );
}

export async function getItem(id: string, viewer: Viewer): Promise<Item> {
  const it = (await load()).get(id);
  if (!it) throw new StorageError("Élément introuvable", 404, "itemNotFound");
  assertCanSee(it, viewer);
  return it;
}

/** `space` désigne l'espace quand `parentId` est la racine ; sinon l'espace est celui du dossier parent. */
export function createFolder(
  name: unknown,
  parentId: string | null,
  folderType: unknown,
  rootSpace: DocSpace,
  viewer: Viewer,
  tierId?: unknown,
): Promise<Item> {
  // À la racine, la base est obligatoire ; dans un sous-dossier, elle est héritée (la valeur envoyée est ignorée).
  if (parentId === null && !isFolderBase(folderType)) {
    throw new StorageError(`Un dossier racine doit avoir une base (${FOLDER_BASES.join(", ")})`, 400, "rootNeedsBase");
  }
  return mutate((items) => {
    assertFolder(items, parentId);
    const space = spaceAt(items, parentId, rootSpace);
    assertCanWrite(space, viewer);
    const type = parentId ? rootType(items, parentId) : (folderType as FolderBase);
    if (parentId === null) assertBaseFree(items, type!, space);
    assertFreeName(items, parentId, space, cleanName(name));
    const cleanTierId =
      parentId !== null && (type === "client" || type === "fournisseur") && typeof tierId === "string" && tierId.trim()
        ? tierId.trim()
        : undefined;
    const now = Date.now();
    const item: Item = {
      id: randomUUID(),
      type: "folder",
      name: cleanName(name),
      parentId,
      size: 0,
      mime: "",
      ...(type ? { folderType: type } : {}),
      ...(cleanTierId ? { tierId: cleanTierId } : {}),
      ...(space === "private" ? { space } : {}),
      createdBy: viewer.accountId,
      createdAt: now,
      updatedAt: now,
    };
    items.set(item.id, item);
    return item;
  });
}

export async function saveUpload(
  file: File,
  parentId: string | null,
  rootSpace: DocSpace,
  viewer: Viewer,
): Promise<Item> {
  if (file.size > MAX_UPLOAD_BYTES)
    throw new StorageError(`« ${file.name} » dépasse la taille maximale`, 413, "tooLarge", { name: file.name });
  const name = cleanName(file.name || "sans titre");
  {
    const items = await load();
    assertFolder(items, parentId);
    assertCanWrite(spaceAt(items, parentId, rootSpace), viewer);
  }
  const id = randomUUID();
  const dest = filePath(id);
  await mkdir(FILES, { recursive: true });
  try {
    await pipeline(Readable.fromWeb(file.stream() as unknown as WebReadableStream), createWriteStream(dest));
  } catch (err) {
    await rm(dest, { force: true });
    throw err;
  }
  const { size } = await stat(dest);
  // Même contrôle que le dépôt : contenu conforme à l'extension (un fichier renommé ou tronqué est refusé).
  const invalid = await conformityOnDisk(dest, size, file.name);
  if (invalid) {
    await rm(dest, { force: true });
    throw new StorageError(`« ${file.name} » : fichier non conforme (${invalid.code})`, 415, "nonConforming", {
      name: file.name,
      reason: conformityMessage(invalid),
    });
  }
  const hash = await hashOnDisk(id);

  try {
    return await mutate((items) => {
      assertFolder(items, parentId);
      const space = spaceAt(items, parentId, rootSpace);
      assertCanWrite(space, viewer);
      const target = parentId ?? inboxId(items, space);
      const now = Date.now();
      const item: Item = {
        id,
        type: "file",
        name: uniqueName(items, target, space, name),
        parentId: target,
        size,
        hash,
        mime: file.type || "application/octet-stream",
        ...(space === "private" ? { space } : {}),
        createdBy: viewer.accountId,
        createdAt: now,
        updatedAt: now,
      };
      items.set(id, item);
      void logActivity(item, viewer.accountId, [{ kind: "deposited" }]).written;
      return item;
    });
  } catch (err) {
    await rm(dest, { force: true });
    throw err;
  }
}

/**
 * Découpe un PDF selon un plan (pages réordonnées, tournées, retirées, réparties en documents) : crée un fichier par
 * document dans le même dossier, puis met l'original à la corbeille (restaurable). Demande les droits de création et
 * de suppression. Renvoie les fichiers créés et les identifiants qui disparaissent de la vue.
 */
export async function splitPdf(
  id: string,
  rawPlan: unknown,
  viewer: Viewer,
): Promise<{ created: Item[]; trashed: string[] }> {
  assertAction(viewer, "create", "createDocuments");
  assertAction(viewer, "delete", "replaceDocument");
  const original = (await load()).get(id);
  if (!original || original.type !== "file") throw new StorageError("Fichier introuvable", 404, "fileNotFound");
  assertCanSee(original, viewer);
  if (original.mime !== "application/pdf") throw new StorageError("Seul un PDF peut être découpé", 400, "onlyPdfSplit");

  let source: PDFDocument;
  try {
    source = await PDFDocument.load(await readFile(filePath(id)), { ignoreEncryption: false });
  } catch {
    throw new StorageError("Ce PDF ne peut pas être lu (protégé ou abîmé)", 400, "unreadablePdf");
  }
  let plan: SplitPlan;
  try {
    plan = parsePlan(rawPlan, source.getPageCount());
  } catch (err) {
    if (!(err instanceof SplitPlanError)) throw err;
    throw new StorageError(`Découpe invalide (${err.code})`, 400, "invalidSplit", {
      reason: { key: `preview:split.errors.${err.code}` },
    });
  }

  // Fabrication des fichiers hors de la file d'écriture de l'index (c'est le plus long).
  const parts: { id: string; size: number; hash: string }[] = [];
  await mkdir(FILES, { recursive: true });
  try {
    for (const group of plan) {
      const doc = await PDFDocument.create();
      const pages = await doc.copyPages(
        source,
        group.map((p) => p.page),
      );
      pages.forEach((page, i) => {
        const extra = group[i]!.rotation;
        if (extra) page.setRotation(degrees((page.getRotation().angle + extra) % 360));
        doc.addPage(page);
      });
      const bytes = await doc.save();
      const partId = randomUUID();
      await writeFile(filePath(partId), bytes);
      parts.push({ id: partId, size: bytes.byteLength, hash: sha256(bytes) });
    }
  } catch (err) {
    await Promise.all(parts.map((p) => rm(filePath(p.id), { force: true })));
    throw err;
  }

  try {
    return await mutate((items) => {
      const it = items.get(id);
      if (!it || !isLive(items, id)) throw new StorageError("Fichier introuvable", 404, "fileNotFound");
      if (isGuest(viewer) && it.createdBy !== viewer.accountId)
        throw new StorageError(
          "Un invité ne peut remplacer que les fichiers qu’il a lui-même déposés",
          403,
          "guestReplaceOwn",
        );
      const space = spaceOf(it);
      assertCanWrite(space, viewer);

      // L'original part d'abord à la corbeille : son nom est libre pour un document unique.
      void logEvents([eventFor(items, it, "trash", { by: viewer.accountId })]);
      void logActivity(it, viewer.accountId, [{ kind: "trashed" }]).written;
      items.set(id, {
        ...it,
        trashedAt: Date.now(),
        trashedBy: viewer.accountId,
        trashedFrom: originOf(items, it.parentId),
      });

      const base = it.name.replace(/\.pdf$/i, "");
      const now = Date.now();
      const created = parts.map((p, i) => {
        const item: Item = {
          id: p.id,
          type: "file",
          name: uniqueName(items, it.parentId, space, `${partName(base, i, parts.length)}.pdf`),
          parentId: it.parentId,
          size: p.size,
          hash: p.hash,
          mime: "application/pdf",
          ...(space === "private" ? { space } : {}),
          createdBy: viewer.accountId,
          createdAt: now,
          updatedAt: now,
        };
        items.set(item.id, item);
        void logActivity(item, viewer.accountId, [{ kind: "split", from: it.name }]).written;
        return item;
      });
      return { created, trashed: [id] };
    });
  } catch (err) {
    await Promise.all(parts.map((p) => rm(filePath(p.id), { force: true })));
    throw err;
  }
}

export function updateItem(id: string, patch: ItemPatch, viewer: Viewer): Promise<Item> {
  return mutate((items) => {
    const it = items.get(id);
    if (!it || !isLive(items, id)) throw new StorageError("Élément introuvable", 404, "itemNotFound");
    assertCanSee(it, viewer);
    assertAction(viewer, "update", "renameOrMove");
    const space = spaceOf(it);
    const next: Item = { ...it };
    const activity: ActivityInput[] = [];

    if (patch.parentId !== undefined && patch.parentId !== it.parentId) {
      const target = patch.parentId;
      assertFolder(items, target);
      // Chaque espace garde ses documents : pas de passage du partagé au privé (ou l'inverse) par un déplacement.
      if (spaceAt(items, target, space) !== space)
        throw new StorageError(
          "Impossible de déplacer un élément entre les fichiers partagés et privés",
          400,
          "crossSpaceMove",
        );
      if (target === id || (target && descendants(items, id).some((d) => d.id === target)))
        throw new StorageError("Impossible de déplacer un dossier dans lui-même", 400, "moveIntoSelf");
      if (!canMoveInto(items, it, target))
        throw new StorageError("Ce déplacement n’est pas autorisé", 400, "moveNotAllowed");
      next.parentId = target;
      next.name = uniqueName(items, target, space, next.name, id);
    }
    if (patch.name !== undefined) {
      const newName = cleanName(patch.name);
      assertFreeName(items, next.parentId, space, newName, id);
      next.name = newName;
    }
    if (patch.qualification === null) delete next.qualification;
    else if (patch.qualification !== undefined)
      next.qualification = checkQualification(items, next, patch.qualification);
    // « Document vu » ne compte pas comme une modification du document (date de modification inchangée).
    if (patch.seen !== undefined && it.type === "file" && patch.seen !== Boolean(it.seenAt)) {
      if (patch.seen) Object.assign(next, { seenAt: Date.now(), seenBy: viewer.accountId });
      else {
        delete next.seenAt;
        delete next.seenBy;
      }
      activity.push({ kind: patch.seen ? "seen" : "unseen" });
    }
    if (next.parentId !== it.parentId)
      activity.push({ kind: "moved", from: pathNames(items, it.parentId), to: pathNames(items, next.parentId) });
    if (next.name !== it.name) activity.push({ kind: "renamed", from: it.name, to: next.name });
    if (patch.qualification !== undefined)
      activity.push(
        ...qualificationActivities(it.qualification, next.qualification, (fid) => items.get(fid)?.name ?? "?"),
      );
    if (activity.some((a) => a.kind !== "seen" && a.kind !== "unseen") || patch.qualification !== undefined)
      next.updatedAt = Date.now();
    items.set(id, next);
    void logActivity(next, viewer.accountId, activity).written;
    // Un dossier déplacé dans une autre arborescence en prend le type (lui et ses sous-dossiers).
    if (next.type === "folder" && next.parentId !== it.parentId && next.parentId !== null) {
      setTreeType(items, id, rootType(items, next.parentId));
    }
    return items.get(id)!;
  });
}

/**
 * « Supprimer » : met l'élément (et son contenu) à la corbeille. Renvoie les identifiants qui disparaissent de la vue.
 * Un invité ne peut supprimer que ce qu'il a lui-même créé ou importé.
 */
export function trashItem(id: string, viewer: Viewer): Promise<string[]> {
  return mutate((items) => {
    const it = items.get(id);
    if (!it || !isLive(items, id)) throw new StorageError("Élément introuvable", 404, "itemNotFound");
    assertCanSee(it, viewer);
    assertAction(viewer, "delete", "deleteFiles");
    if (isGuest(viewer) && it.createdBy !== viewer.accountId)
      throw new StorageError(
        "Un invité ne peut supprimer que les fichiers qu’il a lui-même déposés",
        403,
        "guestDeleteOwn",
      );
    void logEvents([eventFor(items, it, "trash", { by: viewer.accountId })]);
    void logActivity(it, viewer.accountId, [{ kind: "trashed" }]).written;
    items.set(id, {
      ...it,
      trashedAt: Date.now(),
      trashedBy: viewer.accountId,
      trashedFrom: originOf(items, it.parentId),
    });
    return [id, ...descendants(items, id).map((d) => d.id)];
  });
}

/** Contenu de la corbeille d'un espace, du plus récent au plus ancien. */
export async function listTrash(space: DocSpace, viewer: Viewer): Promise<TrashEntry[]> {
  await queue;
  if (space === "private" && !viewer.canSeePrivate) return [];
  const items = await load();
  return [...items.values()]
    .filter((it): it is Item & { trashedAt: number } => Boolean(it.trashedAt) && spaceOf(it) === space)
    .map((it) => {
      // Contenu parti avec le dossier (sans ce qui a été supprimé séparément, qui a sa propre ligne).
      const files =
        it.type === "file"
          ? [it]
          : descendants(items, it.id).filter((d) => d.type === "file" && !d.trashedAt && isLive(items, d.parentId));
      return {
        ...it,
        trashedByName: accountName(it.trashedBy),
        fromPath: (it.trashedFrom ?? []).map((o) => o.name),
        fileCount: files.length,
        totalSize: files.reduce((n, f) => n + f.size, 0),
        expiresAt: expiresAt(it.trashedAt),
      };
    })
    .sort((a, b) => b.trashedAt - a.trashedAt);
}

function assertTrashed(items: Map<string, Item>, id: string, viewer: Viewer): Item {
  const it = items.get(id);
  if (!it?.trashedAt) throw new StorageError("Élément introuvable dans la corbeille", 404, "notInTrash");
  assertCanSee(it, viewer);
  return it;
}

/**
 * Restaure un élément de la corbeille :
 * - à sa place d'origine si son dossier existe toujours ;
 * - sinon en recréant le chemin d'origine (dossiers du même nom) ;
 * - en dernier recours dans « Documents à classer ».
 * Un invité ne peut restaurer que ce qu'il a lui-même supprimé (bouton « Annuler »).
 */
export function restoreItem(id: string, viewer: Viewer): Promise<RestoreResult> {
  return mutate((items) => {
    const it = assertTrashed(items, id, viewer);
    assertAction(viewer, "delete", "manageTrash");
    if (isGuest(viewer) && it.trashedBy !== viewer.accountId)
      throw new StorageError(
        "Un invité ne peut pas restaurer les fichiers supprimés par d’autres",
        403,
        "guestRestoreOthers",
      );
    const space = spaceOf(it);
    let parent: string | null = it.parentId;
    let outcome: RestoreOutcome = "origin";

    const parentOk = parent === null || isLive(items, parent);
    if (parent === null) {
      // Dossier racine : sa base a pu être reprise par un autre dossier entre-temps.
      if (!it.folderType || siblings(items, null, space, id).some((x) => x.folderType === it.folderType)) {
        parent = inboxId(items, space);
        outcome = "inbox";
      }
    } else if (!parentOk) {
      parent = recreatePath(items, it.trashedFrom ?? [], space, viewer);
      outcome = parent ? "recreated" : "inbox";
      if (!parent) parent = inboxId(items, space);
    }

    const next: Item = { ...it, parentId: parent, name: uniqueName(items, parent, space, it.name, id) };
    delete next.trashedAt;
    delete next.trashedBy;
    delete next.trashedFrom;
    next.updatedAt = Date.now();
    items.set(id, next);
    if (next.type === "folder" && parent !== it.parentId) {
      setTreeType(items, id, parent ? rootType(items, parent) : next.folderType);
    }
    const locationName = parent ? items.get(parent)!.name : "la racine";
    void logEvents([eventFor(items, it, "restore", { by: viewer.accountId, location: locationName, outcome })]);
    void logActivity(it, viewer.accountId, [{ kind: "restored", location: locationName }]).written;
    return {
      item: items.get(id)!,
      outcome,
      locationName,
      restored: [
        id,
        ...descendants(items, id)
          .filter((d) => isLive(items, d.id))
          .map((d) => d.id),
      ],
    };
  });
}

/** Recrée (ou retrouve) le chemin d'origine ; renvoie le dossier final, ou null si la racine ne peut être recréée. */
function recreatePath(items: Map<string, Item>, path: TrashOrigin[], space: DocSpace, viewer: Viewer): string | null {
  let cur: string | null = null;
  for (const seg of path) {
    const existing: Item | undefined = siblings(items, cur, space).find(
      (x) => x.type === "folder" && nameKey(x.name) === nameKey(seg.name),
    );
    if (existing) {
      cur = existing.id;
      continue;
    }
    // Racine : il faut une base libre ; sinon on abandonne (→ « Documents à classer »).
    if (cur === null) {
      const base = seg.folderType;
      if (!base || siblings(items, null, space).some((x) => x.folderType === base)) return null;
    }
    const now = Date.now();
    const type = cur ? rootType(items, cur) : seg.folderType;
    const folder: Item = {
      id: randomUUID(),
      type: "folder",
      name: seg.name,
      parentId: cur,
      size: 0,
      mime: "",
      ...(type ? { folderType: type } : {}),
      ...(space === "private" ? { space } : {}),
      createdBy: viewer.accountId,
      createdAt: now,
      updatedAt: now,
    };
    items.set(folder.id, folder);
    cur = folder.id;
  }
  return cur;
}

function assertCanPurge(viewer: Viewer) {
  if (isGuest(viewer))
    throw new StorageError("Un invité ne peut pas supprimer définitivement des fichiers", 403, "guestPurge");
}

/** Suppression définitive d'un élément de la corbeille (et de tout son contenu). */
export async function purgeItem(id: string, viewer: Viewer): Promise<string[]> {
  assertCanPurge(viewer);
  const removed = await mutate((items) => {
    const it = assertTrashed(items, id, viewer);
    void logEvents([eventFor(items, it, "purge", { by: viewer.accountId })]);
    const all = [it, ...descendants(items, id)];
    for (const x of all) items.delete(x.id);
    return all;
  });
  await removeFiles(removed);
  return removed.map((x) => x.id);
}

/** Vide la corbeille d'un espace. */
export async function emptyTrash(space: DocSpace, viewer: Viewer): Promise<number> {
  assertCanPurge(viewer);
  if (space === "private" && !viewer.canSeePrivate) return 0;
  const removed = await mutate((items) => {
    const out: Item[] = [];
    const events: TrashEvent[] = [];
    for (const it of Array.from(items.values())) {
      if (!it.trashedAt || spaceOf(it) !== space || !items.has(it.id)) continue;
      events.push(eventFor(items, it, "purge", { by: viewer.accountId, reason: "empty" }));
      for (const x of [it, ...descendants(items, it.id)]) {
        if (items.delete(x.id)) out.push(x);
      }
    }
    void logEvents(events);
    return out;
  });
  await removeFiles(removed);
  return removed.filter((x) => x.trashedAt).length;
}

export async function openFile(id: string, viewer: Viewer, range?: { start: number; end: number }) {
  const item = await getItem(id, viewer);
  if (item.type !== "file") throw new StorageError("Ce n'est pas un fichier", 400, "notAFile");
  const p = filePath(id);
  const { size } = await stat(p);
  const stream = createReadStream(p, range);
  return { item, size, stream: Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array> };
}
