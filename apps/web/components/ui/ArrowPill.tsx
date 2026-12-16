import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

// Customer-side call to action: pill with an arrow disc.
export default function ArrowPill({ href, children, light = false }: { href: string; children: React.ReactNode; light?: boolean }) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-3 rounded-full py-1.5 pr-1.5 pl-5 text-sm font-medium whitespace-nowrap transition duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.98] ${light ? "bg-white text-ink hover:bg-paper hover:shadow-horizon-deep/20" : "bg-ink text-white hover:bg-black hover:shadow-ink/30"}`}
    >
      {children}
      <span className={`grid size-8 place-items-center rounded-full transition-transform duration-300 group-hover:rotate-45 group-hover:scale-110 ${light ? "bg-ink text-white" : "bg-white text-ink"}`}>
        <ArrowUpRight className="size-4" aria-hidden />
      </span>
    </Link>
  );
}
