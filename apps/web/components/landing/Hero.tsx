import Image from 'next/image';
import { ArrowRight, Search } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import ArrowPill from '@/components/ui/ArrowPill';
import TornEdge from '@/components/ui/TornEdge';
import { photo } from '@/lib/utils';

// Landing hero: mountain photo under a sky gradient, serif headline, destination search.
export default function Hero() {
  return (
    <section className="relative flex min-h-[42rem] flex-col overflow-hidden bg-horizon text-white">
      <Image
        src={photo('1506905925346-21bda4d32df4', 2000)}
        alt="Snowy mountain peaks above the clouds"
        fill
        preload
        sizes="100vw"
        className="object-cover"
      />
      <span className="absolute inset-0 bg-gradient-to-b from-horizon-deep/80 via-horizon/40 to-sky-wash/70" />

      <Navbar overlay />

      <div className="relative mx-auto grid w-full max-w-6xl gap-8 px-5 pt-14 sm:px-8 lg:grid-cols-[1fr_20rem] lg:pt-20">
        <h1 className="font-display text-6xl leading-[0.95] tracking-tight sm:text-8xl">
          Discover the world
          <br />
          in a new way
        </h1>
        <div className="space-y-5 lg:pt-4">
          <p className="text-sm text-white/90">
            Guided trips from trusted travel agencies. See the dates, the price
            and the seats left before you book.
          </p>
          <ArrowPill href="#trips" light>
            Explore trips
          </ArrowPill>
        </div>
      </div>

      <form
        action="/packages"
        role="search"
        className="relative mx-auto mt-auto mb-20 flex w-[calc(100%-2.5rem)] max-w-xl items-center gap-2 rounded-full bg-white p-1.5 pl-5 text-ink shadow-xl shadow-horizon-deep/20"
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
        <button className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white hover:bg-black">
          Search <ArrowRight className="size-4" aria-hidden />
        </button>
      </form>
      <TornEdge className="text-white" />
    </section>
  );
}
