import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CalendarDays, Clock, MapPin, Users } from "lucide-react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import TripCard from "@/components/packages/TripCard";
import { buttonClass } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/States";
import { getPublished, listPublished } from "@/lib/api/packages";
import { cover, date, money } from "@/lib/utils";

export default function PackagePage({ params }: PageProps<"/packages/[id]">) {
  return (
    <main className="min-h-screen bg-paper">
      <Navbar />
      <Suspense fallback={<DetailSkeleton />}>
        <Detail params={params} />
      </Suspense>
      <Footer />
    </main>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const trip = await getPublished(id);
  if (!trip) notFound();

  const seatsLeft = trip.capacity - trip.bookedSeats;
  const facts = [
    { icon: CalendarDays, label: "Dates", value: `${date(trip.startDate)} – ${date(trip.endDate)}` },
    { icon: Clock, label: "Duration", value: `${trip.durationDays} days / ${Math.max(0, trip.durationDays - 1)} nights` },
    { icon: Users, label: "Seats left", value: seatsLeft > 0 ? `${seatsLeft} of ${trip.capacity}` : "Sold out" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 pt-4 sm:px-8">
      <Link href="/packages" className="inline-flex items-center gap-1.5 text-sm text-ink/70 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> All trips
      </Link>

      <div className="mt-4 flex min-h-72 items-end rounded-[2rem] p-6 text-white sm:p-10" style={{ background: cover(trip.destination, trip.coverImageUrl) }}>
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-sm backdrop-blur">
            <MapPin className="size-4" aria-hidden /> {trip.destination}
          </p>
          <h1 className="mt-3 text-5xl font-display tracking-tight text-balance sm:text-7xl">{trip.title}</h1>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          <dl className="grid gap-3 sm:grid-cols-3">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-2xl bg-white p-4">
                <dt className="flex items-center gap-1.5 text-sm text-ink/60"><Icon className="size-4" aria-hidden /> {label}</dt>
                <dd className="mt-1 font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          <section>
            <h2 className="font-display text-4xl">About this trip</h2>
            <p className="mt-3 leading-relaxed whitespace-pre-line text-ink/80">{trip.description}</p>
          </section>

          {trip.itinerary.length > 0 && (
            <section>
              <h2 className="font-display text-4xl">Itinerary</h2>
              <ol className="mt-4 space-y-0">
                {trip.itinerary.map((d, i) => (
                  <li key={d.day} className="relative flex gap-4 pb-6">
                    {i < trip.itinerary.length - 1 && <span className="absolute top-10 bottom-0 left-5 w-px bg-ink/15" aria-hidden />}
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold-soft text-sm font-semibold">{d.day}</span>
                    <div className="pt-2">
                      <p className="font-medium">{d.title}</p>
                      {d.location && <p className="text-sm text-ink/60">{d.location}</p>}
                      {d.description && <p className="mt-1 text-ink/75">{d.description}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm lg:sticky lg:top-6">
          <p className="text-sm text-ink/60">Price per person</p>
          <p className="text-3xl font-semibold tabular-nums">{money(trip.price, trip.currency)}</p>
          <p className="mt-3 text-sm text-ink/70">
            Departs {date(trip.startDate)}. {seatsLeft > 0 ? `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left.` : "This trip is full."}
          </p>
          {seatsLeft > 0 ? (
            <Link href={`/booking/${trip.id}`} className={`${buttonClass("primary")} mt-5 w-full`}>Book this trip</Link>
          ) : (
            <Link href="/packages" className={`${buttonClass("outline")} mt-5 w-full`}>See other trips</Link>
          )}
          <p className="mt-3 text-center text-xs text-ink/60">No payment now. The agency confirms your booking by email.</p>
        </aside>
      </div>

      <Suspense>
        <Similar id={trip.id} destination={trip.destination} />
      </Suspense>
    </div>
  );
}

async function Similar({ id, destination }: { id: string; destination: string }) {
  const all = await listPublished({ limit: 20 }).then((r) => r.items, () => []);
  const others = all
    .filter((t) => t.id !== id)
    .filter((t) => t.capacity > t.bookedSeats)
    .sort((a, b) => Number(b.destination === destination) - Number(a.destination === destination))
    .slice(0, 3);
  if (!others.length) return null;
  return (
    <section className="mt-16">
      <h2 className="mb-6 font-display text-4xl">You might also like</h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {others.map((t) => <TripCard key={t.id} trip={t} />)}
      </div>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading trip" className="mx-auto max-w-6xl space-y-6 px-5 pt-8 sm:px-8">
      <Skeleton className="h-72 rounded-[2rem]" />
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <Skeleton className="h-64" />
        <Skeleton className="h-56" />
      </div>
    </div>
  );
}
