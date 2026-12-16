import TornEdge from '@/components/ui/TornEdge';

const TICKER = [
  'We are explorers making every trip unforgettable',
  'Mountains',
  'Lakes',
  'Coast',
  'Book in three steps',
];

// Staggered serif "Find your Perfect Trip", then a ticker band.
export default function Intro() {
  return (
    <section className="relative bg-white pt-16 pb-24 sm:pt-24">
      <h2 className="mx-auto grid max-w-6xl gap-2 px-5 font-display text-6xl leading-[0.95] tracking-tight sm:px-8 sm:text-8xl">
        <span>Find your</span>
        <span className="flex flex-wrap items-end gap-x-10 gap-y-4 sm:pl-[16%]">
          Perfect
          <span className="max-w-56 pb-2 font-sans text-sm leading-relaxed tracking-normal text-ink/60">
            Guided trips from trusted travel agencies. Dates, price and seats
            left, before you book.
          </span>
          <span className="sm:ml-auto">Trip</span>
        </span>
      </h2>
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
