import Image from 'next/image';
import { Search, ShieldCheck, Ticket } from 'lucide-react';
import { photo } from '@/lib/utils';

const STEPS = [
  {
    icon: Search,
    title: 'Pick a trip',
    text: 'Browse published packages with dates, price and seats left up front.',
  },
  {
    icon: Ticket,
    title: 'Book your seats',
    text: 'Choose how many travellers. The agency gets your booking straight away.',
  },
  {
    icon: ShieldCheck,
    title: 'Get confirmed',
    text: 'The agency confirms and you get an email with your trip details.',
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-8 bg-white px-5 py-24 sm:px-8">
      <div className="mx-auto max-w-6xl text-center">
        <h2 className="font-display text-5xl leading-none tracking-tight sm:text-7xl">
          Booking in
          <br />
          three steps
        </h2>
        <ol className="mt-14 grid gap-6 text-left md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="rounded-2xl bg-paper p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-full bg-white text-horizon-deep shadow-sm">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="font-display text-4xl text-ink/25">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-6 text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-ink/65">{text}</p>
            </li>
          ))}
        </ol>
        <div className="relative mt-10 aspect-[21/9] overflow-hidden rounded-[2rem]">
          <Image
            src={photo('1530521954074-e64f6810b32d', 1600)}
            alt="Traveller waiting at an airport gate"
            fill
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}
