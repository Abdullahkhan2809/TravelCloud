// Server-side reads of the public package API. Kept apart from lib/api/client,
// which imports the browser-only session hook.
import type { TravelPackage } from "@/types/package";

// Server-side: calls the service directly (read at runtime, so Compose sets it).
const BASE = process.env.PACKAGE_SERVICE_URL ?? "http://localhost:3002";

export async function listPublished(params: { destination?: string; limit?: number; page?: number } = {}) {
  const q = new URLSearchParams({ limit: String(params.limit ?? 20), page: String(params.page ?? 1) });
  if (params.destination) q.set("destination", params.destination);
  const res = await fetch(`${BASE}/packages?${q}`);
  if (!res.ok) throw new Error(`Package service returned ${res.status}`);
  return (await res.json()) as { items: TravelPackage[]; total: number; page: number; limit: number };
}

/** Returns null when the package does not exist or is not published. */
export async function getPublished(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const res = await fetch(`${BASE}/packages/${id}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Package service returned ${res.status}`);
  return (await res.json()) as TravelPackage;
}
