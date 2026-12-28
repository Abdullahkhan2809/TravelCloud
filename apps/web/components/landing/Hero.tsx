import Image from 'next/image';
import { ArrowRight, Search } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import ArrowPill from '@/components/ui/ArrowPill';
import TornEdge from '@/components/ui/TornEdge';
import { photo } from '@/lib/utils';
import { Item, Line, Parallax, Stagger } from './motion';

// Landing hero: mountain photo under a sky gradient, serif headline, destination search.
export default function Hero() {
  return (
    <section className="relative flex min-h-[42rem] flex-col overflow-hidden bg-horizon text-white">
      <Parallax edge="top" range={[0, 220]} className="absolute inset-0">
        <Image
          src={photo('1506905925346-21bda4d32df4', 2000)}
          alt="Snowy mountain peaks above the clouds"
          fill
          preload
          sizes="100vw"
          className="scale-110 object-cover"
        />
      </Parallax>
      <span className="absolute inset-0 bg-gradient-to-b from-horizon-deep/80 via-horizon/40 to-sky-wash/70" />

      <Navbar overlay />

      {/* Copy moves up faster than the photo and fades as the hero leaves. */}
      <Parallax edge="top" range={[0, -140]} fade className="relative">
        <Stagger
          onLoad
          delay={0.25}
          className="mx-auto grid w-full max-w-6xl gap-8 px-5 pt-14 sm:px-8 lg:grid-cols-[1fr_20rem] lg:pt-20"
        >
          <h1 className="font-display text-6xl leading-[0.95] tracking-tight sm:text-8xl">
            <Line>Discover the world</Line>
            <Line>in a new way</Line>
          </h1>
          <div className="space-y-5 lg:pt-4">
            <Item as="p" className="text-sm text-white/90">
              Guided trips from trusted travel agencies. See the dates, the
              price and the seats left before you book.
            </Item>
            <Item>
              <ArrowPill href="#trips" light>
                Explore trips
              </ArrowPill>
            </Item>
          </div>
        </Stagger>
      </Parallax>

      <Stagger onLoad delay={0.8} className="relative mt-auto mb-20 w-full">
        <Item>
          <form
            action="/packages"
            role="search"
            className="relative mx-auto flex w-[calc(100%-2.5rem)] max-w-xl items-center gap-2 rounded-full bg-white p-1.5 pl-5 text-ink shadow-xl shadow-horizon-deep/20"
          >
            <Search className="size-5 shrink-0 text-ink/50" aria-hidden />
            <label htmlFor="hero-destination" className="sr-only">
              Where do you want to go?
            </label>
            <input
              id="hero-destination"
              name="destination"
              placeholder="Where do you want to go? Try Hunza"
              className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-ink/50"
            />
            <button className="group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white transition hover:bg-black active:scale-95">
              Search{' '}
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </button>
          </form>
        </Item>
      </Stagger>
      <TornEdge className="text-white" />
    </section>
  );
}
