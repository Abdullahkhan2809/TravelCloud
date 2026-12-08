import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/30 disabled:bg-cream disabled:text-ink/60 aria-invalid:border-red-400";

// Label + control + hint/error, so every form field reads the same.
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-xs text-red-700">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-ink/70">{hint}</span>
      )}
    </label>
  );
}
