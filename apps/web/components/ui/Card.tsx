import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

// White panel with the corner "open" button cut out, as in the design.
export default function Card({
  title,
  href,
  action,
  className = "",
  children,
}: {
  title: string;
  href?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`relative rounded-[1.75rem] bg-white p-5 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3 pr-12">
        <h2 className="text-xl font-medium">{title}</h2>
        {action}
      </div>
      {href && (
        <Link
          href={href}
          aria-label={`Open ${title}`}
          className="absolute right-0 top-0 grid size-12 place-items-center rounded-full border border-ink/15 bg-cream outline-8 outline-[#f1efe9] hover:bg-gold-soft"
        >
          <ArrowUpRight className="size-5" aria-hidden />
        </Link>
      )}
      {children}
    </section>
  );
}
