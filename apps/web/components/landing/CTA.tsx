import Image from 'next/image';
import Link from 'next/link';
import ArrowPill from '@/components/ui/ArrowPill';
import TornEdge from '@/components/ui/TornEdge';
import { photo } from '@/lib/utils';

// "For travel agencies" band: sends agencies to sign up or sign in.
export default function CTA() {
  return (
    <section
      id="agencies"
      className="relative scroll-mt-8 overflow-hidden bg-horizon px-5 py-28 text-center text-white sm:px-8"
    >
      <Image src={photo('1476514525535-07fb3b4ae5f1')} alt="" fill sizes="100vw" className="object-cover" />
      <TornEdge top className="text-horizon" />
      <span className="absolute inset-0 bg-gradient-to-b from-horizon/90 via-horizon/50 to-horizon-deep/70" />
      <div className="relative mx-auto max-w-3xl">
        <p className="text-xs tracking-widest text-white/80 uppercase">
          For travel agencies
        </p>
        <h2 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
          Run your agency from one place.
        </h2>
        <p className="mx-auto mt-5 max-w-lg text-white/85">
          Publish packages, take bookings and track earnings on one dashboard.
          Customers book online, you confirm with one click.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ArrowPill href="/register" light>
            Create agency account
          </ArrowPill>
          <Link
            href="/login"
            className="rounded-full px-6 py-3 text-sm font-medium ring-1 ring-white/60 hover:bg-white/15"
          >
            Agency sign in
          </Link>
        </div>
      </div>
      <TornEdge className="text-white" />
    </section>
  );
}
