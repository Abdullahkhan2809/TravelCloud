import { clearSession, getSession } from "@/lib/auth/session";

// Same-origin /api/v1/<resource>/... paths. On Kubernetes APISIX routes them to the services;
// elsewhere the rewrites in next.config.ts do. Every service uses the same prefix.
export const API = {
  agency: "/api/v1",
  packages: "/api/v1",
  bookings: "/api/v1",
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = getSession()?.accessToken;
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...init.headers,
    },
  });

  if (res.status === 401 && token) {
    clearSession();
    window.location.href = "/login";
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = Array.isArray(body.message) ? body.message.join(", ") : body.message;
    throw new ApiError(res.status, message ?? `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export type Page<T> = { items: T[]; total: number; page: number; limit: number };
