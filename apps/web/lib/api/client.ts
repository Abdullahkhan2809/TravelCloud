import { clearSession, getSession } from "@/lib/auth/session";

export const API = {
  agency: process.env.NEXT_PUBLIC_AGENCY_API ?? "http://localhost:3001",
  packages: process.env.NEXT_PUBLIC_PACKAGE_API ?? "http://localhost:3002",
  bookings: process.env.NEXT_PUBLIC_BOOKING_API ?? "http://localhost:3003",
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
