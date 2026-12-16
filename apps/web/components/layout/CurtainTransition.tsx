'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

const BLINDS = 7;
const EASE = [0.76, 0, 0.24, 1] as const;

// Blinds page transition: on an internal link click the slats drop to cover the
// page, the route changes underneath, then they lift away from the bottom.
// Renders only the overlay; the layout mounts it beside the page inside <Suspense> (it reads the pathname).
export default function CurtainTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [nav, setNav] = useState<{ from: string; href: string } | null>(null);

  useEffect(() => {
    if (reduce) return;
    // Capture phase runs before next/link's handler; preventDefault makes the Link skip its own navigation.
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = (e.target as Element | null)?.closest('a');
      if (!a || a.target || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      // Same page (hash or query only): let it scroll normally.
      if (url.origin !== location.origin || url.pathname === location.pathname)
        return;
      e.preventDefault();
      setNav(
        (cur) =>
          cur ?? {
            from: location.pathname,
            href: url.pathname + url.search + url.hash,
          },
      );
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [reduce]);

  // Never leave the page covered if a navigation stalls.
  useEffect(() => {
    if (!nav) return;
    const t = setTimeout(() => setNav(null), 6000);
    return () => clearTimeout(t);
  }, [nav]);

  const covering = nav !== null && pathname === nav.from;
  const done = () => {
    if (!nav) return;
    if (covering) router.push(nav.href);
    else setNav(null);
  };

  return (
    <div
      aria-hidden
      className={`fixed inset-0 z-[90] flex ${nav ? 'pointer-events-auto' : 'pointer-events-none'}`}
    >
      {Array.from({ length: BLINDS }, (_, i) => (
        <motion.span
          key={i}
          className="h-full flex-1 bg-lime-950"
          initial={false}
          animate={{ scaleY: covering ? 1 : 0 }}
          style={{ originY: covering ? 0 : 1 }}
          transition={{
            duration: 0.5,
            ease: EASE,
            delay: (covering ? i : BLINDS - 1 - i) * 0.045,
          }}
          onAnimationComplete={
            i === (covering ? BLINDS - 1 : 0) ? done : undefined
          }
        />
      ))}
    </div>
  );
}
