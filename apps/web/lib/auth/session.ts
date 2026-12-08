import { useMemo, useSyncExternalStore } from "react";

export type Session = {
  accessToken: string;
  user: { id: string; name: string; email: string };
  agency: { id: string; name: string; slug: string };
  role: string;
};

const KEY = "earthcon.session";

// shortcut: token in localStorage is readable by any XSS, move to an httpOnly cookie via a BFF before production
export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as Session) : null;
}

// The browser fires 'storage' only for other tabs, so writes here dispatch it for this tab too.
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** undefined while rendering on the server or hydrating, null when signed out. */
export function useSession(): Session | null | undefined {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY),
    () => undefined,
  );
  return useMemo(() => (raw === undefined ? undefined : raw ? (JSON.parse(raw) as Session) : null), [raw]);
}

export function saveSession(session: Session) {
  localStorage.setItem(KEY, JSON.stringify(session));
  window.dispatchEvent(new Event("storage"));
}

export function clearSession() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("storage"));
}
