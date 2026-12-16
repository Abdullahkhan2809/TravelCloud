"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { BrandMark } from "@/components/layout/Navbar";
import TornEdge from "@/components/ui/TornEdge";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "Travellers", links: [["/packages", "Trips"], ["/#how", "How it works"], ["/my-account", "My bookings"], ["/#faq", "FAQ"]] },
  { title: "Agencies", links: [["/register", "Create account"], ["/login", "Sign in"]] },
];

// Sticky under-page footer: the page scrolls off it like a sheet of paper.
// The clip-path on the wrapper confines the fixed footer to the wrapper's box,
// so it only shows once scrolling uncovers that space.
// `edge` is the colour of the section above, for the torn paper edge.
export default function Footer({ edge = "text-paper" }: { edge?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const fade = useTransform(scrollYProgress, [0.15, 0.75], [0, 1]);
  const rise = useTransform(scrollYProgress, [0, 1], ["70%", "8%"]);

  return (
    <>
      {/* Outside the clipped box so it also covers the sub-pixel seam where the clip starts. */}
      <div className="relative z-10 h-0">
        <TornEdge className={`top-0! -translate-y-px! rotate-180 ${edge}`} />
      </div>
      <div ref={ref} className="relative h-[36rem] sm:h-[32rem]" style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)" }}>
      <footer className="fixed bottom-0 left-0 flex h-[36rem] w-full flex-col overflow-hidden bg-lime-950 text-white sm:h-[32rem]">
        <motion.div style={reduce ? undefined : { opacity: fade }} className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-5 pt-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr] md:pt-16">
          <div className="col-span-2 md:col-span-1">
            <BrandMark light />
            <p className="mt-4 max-w-xs font-display text-3xl leading-tight">Explore the world. Live the adventure.</p>
          </div>
          {COLUMNS.map((c) => (
            <div key={c.title}>
              <h3 className="text-xs tracking-widest text-sky-wash uppercase">{c.title}</h3>
              <ul className="mt-3 space-y-2 text-white/80">
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="hover:text-white">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </motion.div>
        <p className="mx-auto mt-6 w-full max-w-6xl px-5 text-sm text-white/60 sm:px-8">© 2026 EarthCon. All rights reserved.</p>
        {/* Giant wordmark rising out of the bottom edge as the footer is uncovered. */}
        <motion.p
          aria-hidden
          style={reduce ? { y: "8%" } : { y: rise }}
          className="pointer-events-none mt-auto text-center font-display text-[24vw] leading-[0.78] tracking-tight whitespace-nowrap text-white/90 select-none"
        >
          EarthCon
        </motion.p>
        </footer>
      </div>
    </>
  );
}
