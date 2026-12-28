import { Item, Line, Stagger } from './motion';

const QUESTIONS = [
  {
    q: 'Who runs the trips?',
    a: "Each trip is run by an independent travel agency on EarthCon. The agency's name is shown on every package.",
  },
  {
    q: 'How do I know my booking is confirmed?',
    a: 'Your booking starts as pending. You get an email as soon as the agency confirms it.',
  },
  {
    q: 'Can I cancel a booking?',
    a: 'Yes. Contact the agency, or cancel from your bookings page before the trip starts.',
  },
  {
    q: 'I run a travel agency. Can I list my trips?',
    a: 'Yes. Create a free agency account, add your packages and publish them when they are ready.',
  },
];

export default function FAQ() {
  return (
    <section
      id="faq"
      className="mx-auto max-w-6xl scroll-mt-8 px-5 py-24 sm:px-8"
    >
      <Stagger
        as="h2"
        className="text-center font-display text-5xl leading-none tracking-tight sm:text-7xl"
      >
        <Line>Travel questions,</Line>
        <Line>answered</Line>
      </Stagger>
      <Stagger
        gap={0.08}
        className="mt-14 grid items-start gap-3 md:grid-cols-2"
      >
        {QUESTIONS.map(({ q, a }) => (
          <Item key={q}>
            <details className="group rounded-2xl bg-paper p-5 transition-colors duration-300 hover:bg-cream open:bg-white open:shadow-lg open:shadow-horizon-deep/10">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {q}
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-xl transition duration-300 group-open:rotate-45 group-open:bg-horizon-deep group-open:text-white"
                  aria-hidden
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-ink/70">{a}</p>
            </details>
          </Item>
        ))}
      </Stagger>
    </section>
  );
}
