import type { Tier, TierDraft } from "../domain/tier";

/** Client HTTP du référentiel des tiers (`/api/tiers`), sans React ni cache. */
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Erreur serveur (${res.status})`);
  }
  return res.json() as Promise<T>;
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const tiersApi = {
  list: () => request<Tier[]>("/api/tiers"),
  create: (draft: TierDraft, id?: string) => request<Tier>("/api/tiers", json("POST", id ? { ...draft, id } : draft)),
  update: (id: string, draft: TierDraft) => request<Tier>(`/api/tiers/${encodeURIComponent(id)}`, json("PATCH", draft)),
  remove: (id: string) => request<{ ok: true }>(`/api/tiers/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
