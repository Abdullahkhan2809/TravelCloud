'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import {
  animate,
  motion,
  MotionConfig,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  type Variants,
} from 'motion/react';

// Landing motion language, one rule per kind of element:
//   display headings  → lines rise out of a mask, staggered (the signature move)
//   copy, buttons     → fade and a short rise, after the heading
//   photos            → unveil upwards with a clip, settling from a slight zoom
//   cards             → staggered rise as a group
//   backgrounds       → scroll-linked parallax, slower than the page
// Everything plays once, on entering the viewport, and uses only transform/opacity/clip-path.
export const EASE = [0.22, 1, 0.36, 1] as const;
const VIEW = { once: true, margin: '0px 0px -12% 0px' } as const;

const rise: Variants = {
  hidden: { y: '110%' },
  show: { y: 0, transition: { duration: 0.9, ease: EASE } },
};
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

// reducedMotion="user": with the OS setting on, transforms jump to their end state and only opacity fades.
export function MotionRoot({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

const GROUPS = {
  div: motion.div,
  ol: motion.ol,
  dl: motion.dl,
  h1: motion.h1,
  h2: motion.h2,
};

// Plays its children's variants in sequence. `onLoad` plays on mount (hero) instead of on view.
export function Stagger({
  as = 'div',
  children,
  className,
  gap = 0.1,
  delay = 0,
  onLoad = false,
}: {
  as?: keyof typeof GROUPS;
  children: ReactNode;
  className?: string;
  gap?: number;
  delay?: number;
  onLoad?: boolean;
}) {
  const M = GROUPS[as];
  return (
    <M
      className={className}
      initial="hidden"
      {...(onLoad
        ? { animate: 'show' }
        : { whileInView: 'show', viewport: VIEW })}
      variants={{
        show: { transition: { staggerChildren: gap, delayChildren: delay } },
      }}
    >
      {children}
    </M>
  );
}

// One line of a display heading; the padding keeps descenders inside the mask.
export function Line({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`-mb-[0.12em] block overflow-hidden pb-[0.12em] ${className}`}
    >
      <motion.span className="block" variants={rise}>
        {children}
      </motion.span>
    </span>
  );
}

const ITEMS = {
  div: motion.div,
  li: motion.li,
  span: motion.span,
  p: motion.p,
};

export function Item({
  as = 'div',
  children,
  className,
}: {
  as?: keyof typeof ITEMS;
  children: ReactNode;
  className?: string;
}) {
  const M = ITEMS[as];
  return (
    <M className={className} variants={fadeUp}>
      {children}
    </M>
  );
}

// Photo reveal: the clip opens from the bottom edge while the content settles from 1.12x.
export function Unveil({
  children,
  className = '',
  radius = '2rem',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  radius?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ clipPath: `inset(100% 0% 0% 0% round ${radius})` }}
      whileInView={{ clipPath: `inset(0% 0% 0% 0% round ${radius})` }}
      viewport={VIEW}
      transition={{ duration: 1.1, ease: EASE, delay }}
    >
      <motion.div
        className="h-full"
        initial={{ scale: 1.12 }}
        whileInView={{ scale: 1 }}
        viewport={VIEW}
        transition={{ duration: 1.4, ease: EASE, delay }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

// Scroll-linked drift. `edge="top"` maps the element's own exit from the top of the screen (hero);
// the default maps its whole pass through the viewport. Give the element room (negative inset) so edges never show.
export function Parallax({
  children,
  className,
  range,
  fade = false,
  edge = 'view',
}: {
  children: ReactNode;
  className?: string;
  range: [number, number];
  fade?: boolean;
  edge?: 'view' | 'top';
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset:
      edge === 'top'
        ? ['start start', 'end start']
        : ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], range);
  const opacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  return (
    <motion.div
      ref={ref}
      className={className}
      style={reduce ? undefined : fade ? { y, opacity } : { y }}
    >
      {children}
    </motion.div>
  );
}

// A line that fills with the reader's progress through its parent section.
export function ProgressLine({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 85%', 'start 35%'],
  });
  return (
    <div
      ref={ref}
      className={`h-px overflow-hidden bg-ink/10 ${className}`}
      aria-hidden
    >
      <motion.div
        className="h-full origin-left bg-horizon-deep"
        style={{ scaleX: scrollYProgress }}
      />
    </div>
  );
}

// Counts up from 0 when scrolled into view. Server HTML has the real number, so it reads right without JS.
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    if (!inView) {
      el.textContent = '0';
      return;
    }
    const controls = animate(0, value, {
      duration: 1.4,
      ease: EASE,
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    });
    return () => controls.stop();
  }, [inView, value, reduce]);
  return <span ref={ref}>{value}</span>;
}
