import type { ReactNode } from "react";
import { AlertCircle, Compass } from "lucide-react";

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <Compass className="size-8 text-gold" aria-hidden />
      <p className="text-lg font-medium">{title}</p>
      {children && <p className="max-w-md text-ink/70">{children}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl bg-red-50 p-4 text-red-800">
      <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p className="flex-1">{children}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="text-sm font-medium underline underline-offset-4">
          Try again
        </button>
      )}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-xl bg-ink/[0.06] ${className}`} />;
}

export function Loading({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-14" />
      ))}
    </div>
  );
}

// Used where the backend does not support a feature yet: say so instead of faking it.
export function NotAvailable({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink/20 bg-white/60 p-8">
      <p className="text-sm font-medium tracking-wide text-gold uppercase">Not available yet</p>
      <p className="mt-2 text-xl font-medium">{title}</p>
      <div className="mt-2 max-w-xl text-ink/70">{children}</div>
    </div>
  );
}
