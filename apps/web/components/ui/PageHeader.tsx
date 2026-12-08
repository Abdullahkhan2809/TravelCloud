import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

export default function PageHeader({
  title,
  crumbs,
  action,
  children,
}: {
  title: string;
  crumbs?: { href: string; label: string }[];
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-1 text-sm text-ink/60">
            {crumbs.map((c) => (
              <span key={c.href} className="flex items-center gap-1">
                <Link href={c.href} className="hover:text-ink hover:underline">{c.label}</Link>
                <ChevronRight className="size-3.5" aria-hidden />
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">{title}</h1>
        {children && <p className="mt-1 text-ink/70">{children}</p>}
      </div>
      {action}
    </div>
  );
}
