'use client';

import Link from 'next/link';
import { useState, type KeyboardEvent } from 'react';
import { motion, useReducedMotion, type PanInfo } from 'motion/react';
import { cover, date } from '@/lib/utils';
import type { TravelPackage } from '@/types/package';

const pad = (n: number) => String(n).padStart(2, '0');
const SWIPE = 80;

// Swipeable deck of trip covers with a clickable index and a live record panel.
export default function FieldNotesDeck({ trips: FRAMES }: { trips: TravelPackage[] }) {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const go = (n: number) => setActive((n + FRAMES.length) % FRAMES.length);
  const f = FRAMES[active];

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE || info.velocity.x < -500) go(active + 1);
    else if (info.offset.x > SWIPE || info.velocity.x > 500) go(active - 1);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(active + 1);
    if (e.key === 'ArrowLeft') go(active - 1);
  };

  return (
    <div className="grid items-end gap-10 lg:grid-cols-[17rem_1fr_15rem]">
      {/* Deck */}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Field notes, use the arrow keys or swipe"
        tabIndex={0}
        onKeyDown={onKey}
        className="relative order-1 h-[24rem] rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-gold-soft sm:h-[28rem] lg:order-2"
      >
        {FRAMES.map((fr, i) => {
          const d = (i - active + FRAMES.length) % FRAMES.length;
          // The frame just swiped away lies tilted to the left; the rest stack behind the front one.
          const gone = d === FRAMES.length - 1;
          const target = gone
            ? { x: '-62%', y: 24, rotate: -9, scale: 0.94, opacity: 1 }
            : {
                x: d * 10,
                y: -d * 12,
                rotate: d === 0 ? 0 : d % 2 ? 1.5 : -1.5,
                scale: 1 - d * 0.045,
                opacity: d < 5 ? 1 : 0,
              };
          const front = d === 0;
          return (
            <motion.figure
              key={fr.id}
              className="absolute inset-x-0 top-6 mx-auto aspect-[3/4] w-56 bg-black p-2 shadow-2xl shadow-black/60 sm:w-72"
              style={{
                zIndex: gone ? 1 : FRAMES.length - d,
                cursor: front ? 'grab' : 'pointer',
              }}
              initial={false}
              animate={target}
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 260, damping: 30 }
              }
              drag={front ? 'x' : false}
              dragSnapToOrigin
              dragElastic={0.6}
              whileDrag={{ cursor: 'grabbing', rotate: -2 }}
              onDragEnd={front ? onDragEnd : undefined}
              onClick={front ? undefined : () => setActive(i)}
              aria-hidden={!front}
            >
              <div
                role={front ? 'img' : undefined}
                aria-label={front ? `${fr.title}, ${fr.destination}` : undefined}
                className="h-full w-full"
                style={{ background: cover(fr.destination, fr.coverImageUrl) }}
              />
              <figcaption className="absolute top-3 left-3 font-mono text-[10px] tracking-widest text-gold-soft">
                No. {pad(i + 1)}
              </figcaption>
            </motion.figure>
          );
        })}
      </div>

      {/* Index */}
      <ol className="order-3 font-mono text-[11px] tracking-widest uppercase lg:order-1">
        {FRAMES.map((fr, i) => (
          <li key={fr.id} className="border-b border-white/10">
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-current={i === active ? 'true' : undefined}
              className={`flex w-full items-center gap-4 py-2 text-left transition-colors hover:text-white ${i === active ? 'text-white' : 'text-white/45'}`}
            >
              <span className={i === active ? 'text-gold' : ''}>{pad(i)}</span>
              <span className="flex-1">{fr.title}</span>
              <span>{fr.destination}</span>
            </button>
          </li>
        ))}
      </ol>

      {/* Record panel */}
      <div className="order-2 text-white lg:order-3" aria-live="polite">
        <div className="flex justify-between font-mono text-[11px] tracking-widest">
          <span className="text-gold">No. {pad(active + 1)}</span>
          <span className="text-white/50">
            {pad(active + 1)} / {pad(FRAMES.length)}
          </span>
        </div>
        <motion.h3
          key={f.id}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 font-display text-4xl"
        >
          {f.title}
        </motion.h3>
        <dl className="mt-6 grid grid-cols-[4.5rem_1fr] gap-y-1.5 font-mono text-[11px] tracking-widest uppercase">
          <dt className="text-white/45">Where</dt>
          <dd>{f.destination}</dd>
          <dt className="text-white/45">Starts</dt>
          <dd>{date(f.startDate)}</dd>
          <dt className="text-white/45">Length</dt>
          <dd>{f.durationDays} {f.durationDays === 1 ? 'day' : 'days'}</dd>
        </dl>
        <div className="mt-6 flex items-center gap-5 font-mono text-[11px] tracking-widest uppercase">
          <button
            type="button"
            onClick={() => go(active - 1)}
            className="border-b border-gold pb-0.5 hover:text-gold-soft"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => go(active + 1)}
            className="border-b border-gold pb-0.5 hover:text-gold-soft"
          >
            Next
          </button>
          <Link
            href={`/packages/${f.id}`}
            className="ml-auto text-white/60 hover:text-white"
          >
            View trip →
          </Link>
        </div>
      </div>
    </div>
  );
}
