import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import { type Action, hasPermission } from "@casier/core/services";

import { sanitizeTier, type Tier, type TierRole, TierValidationError } from "../domain/tier";
import { demoTiers } from "../infrastructure/demo-data";
import type { TiersViewer } from "./viewer";

/**
 * Stockage sur disque du référentiel des tiers :
 *   STORAGE_DIR/tiers.json → Record<companyId, Tier[]>
 *
 * Même principe d'écriture sérialisée et de cache avec vérification de `mtimeMs` que `@casier/documents`.
 * Si le fichier n'existe pas encore (ou si une entreprise n'y figure pas), les données de démonstration sont
 * initialisées automatiquement au premier accès.
 */
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR ?? "./storage");
const TIERS_FILE = path.join(ROOT, "tiers.json");

export class TiersStorageError extends Error {
  constructor(
    message: string,
    public status = 400,
    public code?: string,
  ) {
    super(message);
  }
}

type StoreData = Record<string, Tier[]>;

let cache: StoreData | null = null;
let cacheMtime = 0;
let queue: Promise<unknown> = Promise.resolve();

const fileMtime = () =>
  stat(TIERS_FILE).then(
    (s) => s.mtimeMs,
    () => 0,
  );

async function load(): Promise<StoreData> {
  if (cache && (await fileMtime()) === cacheMtime) return cache;
  await mkdir(ROOT, { recursive: true });
  try {
    const raw = JSON.parse(await readFile(TIERS_FILE, "utf8")) as unknown;
    cache = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as StoreData) : {};
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    cache = {};
  }
  cacheMtime = await fileMtime();
  return cache;
}

async function persist(data: StoreData): Promise<void> {
  await mkdir(ROOT, { recursive: true });
  const tmp = `${TIERS_FILE}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2));
  await rename(tmp, TIERS_FILE);
  cacheMtime = await fileMtime();
}

function mutate<T>(fn: (data: StoreData) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const data = await load();
    const out = await fn(data);
    await persist(data);
    return out;
  });
  queue = run.catch(() => undefined);
  return run;
}

const serviceOf = (role: TierRole) => (role === "client" ? "ventes" : "achats");

function assertCan(viewer: TiersViewer, roles: readonly TierRole[], action: Action) {
  const allowed = roles.every((r) => hasPermission(viewer.role, null, serviceOf(r), action));
  if (!allowed) throw new TiersStorageError("Action non autorisée", 403, "forbidden");
}

function assertCanRead(viewer: TiersViewer) {
  if (
    !hasPermission(viewer.role, null, "ventes", "read") &&
    !hasPermission(viewer.role, null, "achats", "read") &&
    !hasPermission(viewer.role, null, "documents", "read")
  ) {
    throw new TiersStorageError("Accès non autorisé", 403, "forbidden");
  }
}

function parseDraft(raw: unknown) {
  try {
    return sanitizeTier(raw);
  } catch (err) {
    if (err instanceof TierValidationError) {
      throw new TiersStorageError(err.message, 400, err.code);
    }
    throw err;
  }
}

/** Retourne la liste d'une entreprise, en l'initialisant avec la démonstration si absente. */
async function ensureCompany(companyId: string): Promise<Tier[]> {
  const data = await load();
  if (data[companyId]) return data[companyId];
  return mutate((d) => {
    if (!d[companyId]) d[companyId] = demoTiers();
    return d[companyId];
  });
}

export async function listTiers(viewer: TiersViewer): Promise<Tier[]> {
  assertCanRead(viewer);
  const list = await ensureCompany(viewer.companyId);
  return [...list].sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

export async function getTier(id: string, viewer: TiersViewer): Promise<Tier> {
  assertCanRead(viewer);
  const list = await ensureCompany(viewer.companyId);
  const tier = list.find((t) => t.id === id);
  if (!tier) throw new TiersStorageError("Tiers introuvable", 404, "notFound");
  return tier;
}

export async function createTier(raw: unknown, viewer: TiersViewer): Promise<Tier> {
  const draft = parseDraft(raw);
  assertCan(viewer, draft.roles, "create");
  const requestedId =
    raw && typeof raw === "object" && typeof (raw as { id?: unknown }).id === "string"
      ? (raw as { id: string }).id.trim()
      : "";
  await ensureCompany(viewer.companyId);
  return mutate((data) => {
    const list = (data[viewer.companyId] ??= demoTiers());
    const id = requestedId && !list.some((t) => t.id === requestedId) ? requestedId : randomUUID();
    const now = Date.now();
    const tier: Tier = { id, ...draft, createdAt: now, updatedAt: now };
    list.push(tier);
    return tier;
  });
}

export async function updateTier(id: string, raw: unknown, viewer: TiersViewer): Promise<Tier> {
  const draft = parseDraft(raw);
  await ensureCompany(viewer.companyId);
  return mutate((data) => {
    const list = (data[viewer.companyId] ??= demoTiers());
    const index = list.findIndex((t) => t.id === id);
    if (index === -1) throw new TiersStorageError("Tiers introuvable", 404, "notFound");
    const existing = list[index]!;
    const touchedRoles = [...new Set([...existing.roles, ...draft.roles])];
    assertCan(viewer, touchedRoles, "update");
    const updated: Tier = {
      ...existing,
      ...draft,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: Date.now(),
    };
    list[index] = updated;
    return updated;
  });
}

export async function deleteTier(id: string, viewer: TiersViewer): Promise<void> {
  await ensureCompany(viewer.companyId);
  return mutate((data) => {
    const list = (data[viewer.companyId] ??= demoTiers());
    const index = list.findIndex((t) => t.id === id);
    if (index === -1) throw new TiersStorageError("Tiers introuvable", 404, "notFound");
    assertCan(viewer, list[index]!.roles, "delete");
    list.splice(index, 1);
  });
}
