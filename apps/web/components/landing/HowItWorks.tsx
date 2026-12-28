import Image from 'next/image';
import { Search, ShieldCheck, Ticket } from 'lucide-react';
import { photo } from '@/lib/utils';
import { Item, Line, Parallax, ProgressLine, Stagger, Unveil } from './motion';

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
        <Stagger
          as="h2"
          className="font-display text-5xl leading-none tracking-tight sm:text-7xl"
        >
          <Line>Booking in</Line>
          <Line>three steps</Line>
        </Stagger>
        {/* Fills as the reader scrolls toward the steps: the "journey" before the cards land. */}
        <ProgressLine className="mt-14 hidden md:block" />
        <Stagger
          as="ol"
          gap={0.15}
          className="mt-14 grid gap-6 text-left md:mt-8 md:grid-cols-3"
        >
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <Item
              as="li"
              key={title}
              className="group rounded-2xl bg-paper p-6 transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-xl hover:shadow-horizon-deep/10"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-full bg-white text-horizon-deep shadow-sm transition-colors duration-300 group-hover:bg-horizon-deep group-hover:text-white">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="font-display text-4xl text-ink/25">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-6 text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-ink/65">{text}</p>
            </Item>
          ))}
        </Stagger>
        <Unveil className="mt-10">
          <div className="relative aspect-[21/9] overflow-hidden rounded-[2rem]">
            <Parallax
              range={[-50, 50]}
              className="absolute inset-x-0 -inset-y-16"
            >
              <Image
                src={photo('1530521954074-e64f6810b32d', 1600)}
                alt="Traveller waiting at an airport gate"
                fill
                sizes="(min-width: 1152px) 1152px, 100vw"
                className="object-cover"
              />
            </Parallax>
          </div>
        </Unveil>
      </div>
    </section>
  );
}
