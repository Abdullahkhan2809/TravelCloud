import Image from "next/image";
import Link from "next/link";

const NAV = [
  { href: "/packages", label: "Trips" },
  { href: "/#how", label: "How it works" },
  { href: "/#agencies", label: "For agencies" },
  { href: "/#faq", label: "FAQ" },
];

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-2 ${light ? "text-white" : "text-ink"}`}>
      <Image src="/earthcon-logo.png" alt="" width={48} height={48} className="scale-150" />
      <span className="text-xl font-semibold tracking-tight">EarthCon</span>
    </Link>
  );
}

// `overlay` sits on top of a hero photo; the default sits on the cream page.
export default function Navbar({ overlay = false }: { overlay?: boolean }) {
  const pill = overlay ? "bg-white/15 backdrop-blur" : "bg-white shadow-sm";
  const link = overlay ? "hover:bg-white/20" : "hover:bg-cream";
  return (
    <header className={`relative mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8 ${overlay ? "text-white" : ""}`}>
      <BrandMark light={overlay} />
      <nav aria-label="Main" className={`hidden gap-1 rounded-full p-1 md:flex ${pill}`}>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`rounded-full px-4 py-2 text-sm ${link}`}>
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-2">
        <Link href="/login" className={`hidden rounded-full px-4 py-2 text-sm whitespace-nowrap sm:block ${link}`}>
          Agency sign in
        </Link>
        <Link href="/packages" className={`rounded-full px-5 py-2 text-sm font-medium whitespace-nowrap ${overlay ? "bg-white text-ink hover:bg-gold-soft" : "bg-ink text-gold-soft hover:bg-black"}`}>
          Find a trip
        </Link>
      </div>
    </header>
  );
}
