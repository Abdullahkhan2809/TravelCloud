import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Search, ShieldCheck, Ticket } from "lucide-react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import TripCard from "@/components/packages/TripCard";
import { listPublished } from "@/lib/api/packages";
import type { TravelPackage } from "@/types/package";

const photo = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;

const STYLES = [
  { label: "Mountains", id: "1551632811-561732d1e306", className: "lg:row-span-2" },
  { label: "Culture", id: "1528164344705-47542687000d", className: "" },
  { label: "Coast", id: "1570077188670-e3a8d69ac5ff", className: "" },
];

const STEPS = [
  { icon: Search, title: "Pick a trip", text: "Browse published packages with dates, price and seats left up front." },
  { icon: Ticket, title: "Book your seats", text: "Choose how many travellers. The agency gets your booking straight away." },
  { icon: ShieldCheck, title: "Get confirmed", text: "The agency confirms and you get an email with your trip details." },
];

const FAQ = [
  { q: "Who runs the trips?", a: "Each trip is run by an independent travel agency on EarthCon. The agency's name is shown on every package." },
  { q: "How do I know my booking is confirmed?", a: "Your booking starts as pending. You get an email as soon as the agency confirms it." },
  { q: "Can I cancel a booking?", a: "Yes. Contact the agency, or cancel from your bookings page before the trip starts." },
  { q: "I run a travel agency. Can I list my trips?", a: "Yes. Create a free agency account, add your packages and publish them when they are ready." },
];

export default function LandingPage() {
  return (
    <main className="bg-cream">
      <Hero />

      <section id="trips" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8">
        <SectionHead eyebrow="Open for booking" title="Discover unforgettable trips" link={{ href: "/packages", label: "See all trips" }} />
        <Suspense fallback={<TripsSkeleton />}>
          <Trips />
        </Suspense>
      </section>

      <section id="how" className="scroll-mt-8 bg-white py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <SectionHead eyebrow="How it works" title="Booking in three steps" />
            <ol className="space-y-6">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="flex gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold-soft text-forest">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold">
                      {i + 1}. {title}
                    </h3>
                    <p className="text-ink/70">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem]">
            <Image src={photo("1530521954074-e64f6810b32d", 1200)} alt="Traveller waiting at an airport gate" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <SectionHead eyebrow="Find your style" title="Find the perfect adventure" />
        <div className="grid auto-rows-[16rem] gap-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr]">
          {STYLES.map((s) => (
            <Link key={s.label} href="/packages" className={`group relative overflow-hidden rounded-[2rem] ${s.className}`}>
              <Image src={photo(s.id, 1000)} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <span className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-2xl font-semibold text-white">
                {s.label}
                <ArrowUpRight className="size-10 rounded-full bg-white/20 p-2 backdrop-blur" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="agencies" className="scroll-mt-8 px-5 sm:px-8">
        <div className="relative mx-auto grid max-w-6xl gap-8 overflow-hidden rounded-[2.5rem] bg-forest p-8 text-cream sm:p-12 lg:grid-cols-[1.3fr_1fr]">
          <Image src="/earthcon-logo.png" alt="" width={420} height={420} className="pointer-events-none absolute -right-20 -bottom-24 opacity-10" />
          <div className="relative">
            <p className="text-sm font-medium tracking-wide text-gold-soft uppercase">For travel agencies</p>
            <h2 className="mt-3 text-4xl font-medium sm:text-5xl">Run your agency from one place.</h2>
            <p className="mt-4 max-w-lg text-cream/80">
              Publish packages, take bookings and track earnings on one dashboard. Your customers book online, you confirm with one click.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex items-center gap-2 rounded-full bg-gold-soft px-6 py-3 font-medium text-ink hover:bg-gold">
                Create agency account <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/login" className="rounded-full px-6 py-3 font-medium ring-1 ring-cream/40 hover:bg-white/10">
                Agency sign in
              </Link>
            </div>
          </div>
          <ul className="relative grid content-center gap-3">
            {["Packages with itineraries and seat limits", "Bookings you confirm or cancel", "Earnings and top destinations at a glance"].map((t) => (
              <li key={t} className="rounded-2xl bg-white/10 px-5 py-4 backdrop-blur">
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8">
        <SectionHead eyebrow="Questions" title="Travel questions, answered" />
        <div className="grid gap-3 md:grid-cols-2">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group rounded-2xl bg-white p-5 open:shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {q}
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-cream text-xl transition group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="mt-3 text-ink/70">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="px-5 sm:px-8">
        <div className="relative mx-auto flex min-h-80 max-w-6xl flex-col items-center justify-center overflow-hidden rounded-[2.5rem] p-8 text-center">
          <Image src={photo("1476514525535-07fb3b4ae5f1")} alt="" fill sizes="100vw" className="object-cover" />
          <span className="absolute inset-0 bg-ink/40" />
          <h2 className="relative text-4xl font-medium text-white sm:text-6xl">Ready to explore?</h2>
          <Link href="#trips" className="relative mt-6 rounded-full bg-white px-7 py-3 font-medium hover:bg-gold-soft">
            Find a trip
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}

function Hero() {
  return (
    <section className="relative flex min-h-[44rem] flex-col overflow-hidden rounded-b-[2.5rem] bg-ink text-white">
      <Image
        src={photo("1506905925346-21bda4d32df4", 2000)}
        alt="Snowy mountain peaks above the clouds"
        fill
        preload
        sizes="100vw"
        className="object-cover"
      />
      <span className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60" />

      <Navbar overlay />

      <div className="relative mx-auto mt-auto w-full max-w-6xl px-5 pb-8 sm:px-8">
        <h1 className="text-[clamp(4.5rem,17vw,15rem)] leading-none font-semibold tracking-tighter">Explore</h1>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-6">
          <form action="/packages" role="search" className="flex w-full max-w-xl items-center gap-2 rounded-full bg-white p-1.5 pl-5 text-ink shadow-lg">
            <Search className="size-5 shrink-0 text-ink/50" aria-hidden />
            <label htmlFor="hero-destination" className="sr-only">Where do you want to go?</label>
            <input id="hero-destination" name="destination" placeholder="Where do you want to go? Try Hunza" className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-ink/50" />
            <button className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 font-medium text-gold-soft hover:bg-black">
              Search <ArrowRight className="size-4" aria-hidden />
            </button>
          </form>
          <p className="max-w-xs text-sm text-white/85">
            Guided trips from trusted travel agencies. See the dates, the price and the seats left before you book.
          </p>
        </div>
      </div>
    </section>
  );
}

async function Trips() {
  let trips: TravelPackage[];
  try {
    trips = (await listPublished({ limit: 6 })).items;
  } catch {
    return <Empty>We couldn&apos;t load trips right now. Please refresh in a moment.</Empty>;
  }
  if (!trips.length) return <Empty>No trips are published yet. Check back soon.</Empty>;

  const destinations = new Set(trips.map((t) => t.destination)).size;
  const seats = trips.reduce((sum, t) => sum + t.capacity - t.bookedSeats, 0);

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {trips.map((t, i) => (
          <TripCard key={t.id} trip={t} className={i % 3 === 1 ? "lg:translate-y-10" : ""} />
        ))}
      </div>

      <dl className="mt-24 grid grid-cols-3 divide-x divide-ink/10 text-center">
        {[
          [trips.length, trips.length === 1 ? "Trip listed" : "Trips listed"],
          [destinations, destinations === 1 ? "Destination" : "Destinations"],
          [seats, seats === 1 ? "Seat left" : "Seats left"],
        ].map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse px-2">
            <dd className="text-4xl font-medium text-forest sm:text-5xl">{value}</dd>
            <dt className="mt-1 text-sm text-ink/60">{label}</dt>
          </div>
        ))}
      </dl>
    </>
  );
}

function TripsSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading trips">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-96 animate-pulse rounded-[2rem] bg-white/70" />
      ))}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[2rem] bg-white p-10 text-center text-ink/70">{children}</p>;
}

function SectionHead({ eyebrow, title, link }: { eyebrow: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm font-medium tracking-wide text-gold uppercase">{eyebrow}</p>
        <h2 className="mt-2 text-4xl font-medium sm:text-5xl">{title}</h2>
      </div>
      {link && (
        <Link href={link.href} className="inline-flex items-center gap-1.5 font-medium text-forest hover:underline">
          {link.label} <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}
