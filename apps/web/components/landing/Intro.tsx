import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import TornEdge from '@/components/ui/TornEdge';
import { photo } from '@/lib/utils';
import { Item, Line, Stagger, Unveil } from './motion';

const STYLES = [
  {
    label: 'Mountains',
    id: '1551632811-561732d1e306',
    className: 'lg:row-span-2',
  },
  { label: 'Culture', id: '1528164344705-47542687000d', className: '' },
  { label: 'Coast', id: '1570077188670-e3a8d69ac5ff', className: '' },
];

const TICKER = [
  'We are explorers making every trip unforgettable',
  'Mountains',
  'Lakes',
  'Coast',
  'Book in three steps',
];

// Staggered serif "Find your Perfect Trip", trip-style photos, then a ticker band.
export default function Intro() {
  return (
    <section className="relative bg-white pt-16 pb-24 sm:pt-24">
      <Stagger
        as="h2"
        gap={0.12}
        className="mx-auto grid max-w-6xl gap-2 px-5 font-display text-6xl leading-[0.95] tracking-tight sm:px-8 sm:text-8xl"
      >
        <Line>Find your</Line>
        <span className="flex flex-wrap items-end gap-x-10 gap-y-4 sm:pl-[16%]">
          <Line>Perfect</Line>
          <Item
            as="span"
            className="max-w-56 pb-2 font-sans text-sm leading-relaxed tracking-normal text-ink/60"
          >
            Guided trips from trusted travel agencies. Dates, price and seats
            left, before you book.
          </Item>
          <Line className="sm:ml-auto">Trip</Line>
        </span>
      </Stagger>
      <div className="mx-auto mt-14 grid max-w-6xl auto-rows-[16rem] gap-4 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.2fr_1fr]">
        {STYLES.map((s, i) => (
          <Unveil key={s.label} delay={i * 0.12} className={s.className}>
            <Link
              href="/packages"
              className="group relative block h-full overflow-hidden rounded-[2rem]"
            >
              <Image
                src={photo(s.id, 1000)}
                alt=""
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <span className="absolute right-5 bottom-5 left-5 flex items-center justify-between text-2xl font-semibold text-white">
                {s.label}
                <ArrowUpRight
                  className="size-10 rounded-full bg-white/20 p-2 backdrop-blur transition duration-300 group-hover:rotate-45 group-hover:bg-white group-hover:text-ink"
                  aria-hidden
                />
              </span>
            </Link>
          </Unveil>
        ))}
      </div>
      <div className="relative mt-20">
        <div className="overflow-hidden bg-ink py-4 text-white">
          <p
            className="flex w-max animate-marquee gap-12 font-display text-3xl whitespace-nowrap motion-reduce:animate-none sm:text-4xl"
            aria-hidden
          >
            {[0, 1].map((k) => (
              <span key={k} className="flex gap-12">
                {TICKER.map((t) => (
                  <span key={t} className="flex items-center gap-12">
                    {t} <span className="text-gold">✦</span>
                  </span>
                ))}
              </span>
            ))}
          </p>
        </div>
      </div>
      <TornEdge className="text-horizon" />
    </section>
  );
}
