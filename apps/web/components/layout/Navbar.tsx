"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import ArrowPill from "@/components/ui/ArrowPill";

const NAV = [
  { href: "/packages", label: "Trips" },
  { href: "/#how", label: "How it works" },
  { href: "/#agencies", label: "For agencies" },
  { href: "/#faq", label: "FAQ" },
];

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-2 transition-colors ${light ? "text-white" : "text-ink"}`}>
      <Image src="/earthcon-logo.png" alt="" width={48} height={48} className="scale-150" />
      <span className="font-display text-2xl tracking-tight">EarthCon</span>
    </Link>
  );
}

// Fixed to the top while scrolling. `overlay` starts transparent over the sky hero;
// once the page moves it turns into a frosted white bar on every page.
// The wrapper keeps the bar's height in the flow so content does not jump under it.
export default function Navbar({ overlay = false }: { overlay?: boolean }) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const { scrollYProgress } = useScroll();
  // Landing only: the section on screen keeps the nav pill, so the bar follows the reader.
  const [active, setActive] = useState<string | null>(null);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));
  useEffect(() => {
    if (!overlay) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const href = `/#${e.target.id}`;
          setActive((a) => (e.isIntersecting ? href : a === href ? null : a));
        }),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    NAV.forEach((n) => {
      const el = n.href.startsWith("/#") && document.getElementById(n.href.slice(2));
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [overlay]);
  const current = hovered ?? active;

  const light = overlay && !scrolled;
  const bar = scrolled ? "bg-white/85 py-3 text-ink shadow-sm shadow-horizon-deep/10 backdrop-blur-md" : `py-5 ${light ? "text-white" : "text-ink"}`;
  const pill = light ? "bg-white/20 backdrop-blur" : scrolled ? "bg-ink/5" : "bg-white shadow-sm";
  const hoverFill = light ? "bg-white/30" : "bg-ink/10";

  return (
    <div className="relative z-40 h-[5.5rem]">
      <header className={`fixed inset-x-0 top-0 transition-[padding,background-color,box-shadow,color] duration-300 ${bar}`}>
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <BrandMark light={light} />
          {/* One highlight pill slides between links as the pointer moves along the bar. */}
          <nav aria-label="Main" onMouseLeave={() => setHovered(null)} className={`hidden gap-1 rounded-full p-1 transition-colors md:flex ${pill}`}>
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onMouseEnter={() => setHovered(n.href)}
                onFocus={() => setHovered(n.href)}
                onBlur={() => setHovered(null)}
                aria-current={active === n.href ? "location" : undefined}
                className="relative rounded-full px-4 py-1.5 text-sm focus-visible:outline-none"
              >
                {current === n.href && (
                  <motion.span layoutId="nav-hover" className={`absolute inset-0 rounded-full ${hoverFill}`} transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                )}
                <span className="relative">{n.label}</span>
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className={`group relative hidden rounded-full px-4 py-2 text-sm whitespace-nowrap sm:block ${light ? "hover:bg-white/20" : "hover:bg-ink/5"} transition-colors`}
            >
              Agency sign in
              <span className="absolute inset-x-4 bottom-1.5 h-px origin-left scale-x-0 bg-current transition-transform duration-300 group-hover:scale-x-100" aria-hidden />
            </Link>
            <ArrowPill href="/packages">Find a trip</ArrowPill>
          </div>
        </div>
        {overlay && scrolled && (
          <motion.span aria-hidden style={{ scaleX: scrollYProgress }} className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-horizon" />
        )}
      </header>
    </div>
  );
}
