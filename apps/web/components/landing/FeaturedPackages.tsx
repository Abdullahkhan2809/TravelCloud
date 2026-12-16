import { Suspense, type ReactNode } from 'react';
import TripCard from '@/components/packages/TripCard';
import ArrowPill from '@/components/ui/ArrowPill';
import TornEdge from '@/components/ui/TornEdge';
import { listPublished } from '@/lib/api/packages';
import type { TravelPackage } from '@/types/package';

// Live published trips on the sky-blue band, with totals underneath.
export default function FeaturedPackages() {
  return (
    <section
      id="trips"
      className="relative scroll-mt-8 bg-horizon px-5 pt-20 pb-28 text-white sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-display text-5xl leading-none tracking-tight sm:text-7xl">
            Trips open
            <br />
            for booking
          </h2>
          <div className="max-w-xs space-y-4">
            <p className="text-sm text-white/80">
              Published by agencies on EarthCon, with the seats left shown live.
            </p>
            <ArrowPill href="/packages" light>
              See all trips
            </ArrowPill>
          </div>
        </div>
        <Suspense fallback={<TripsSkeleton />}>
          <Trips />
        </Suspense>
      </div>
      <TornEdge className="text-night" />
    </section>
  );
}

async function Trips() {
  let trips: TravelPackage[];
  try {
    trips = (await listPublished({ limit: 6 })).items;
  } catch {
    return (
      <Empty>
        We couldn&apos;t load trips right now. Please refresh in a moment.
      </Empty>
    );
  }
  if (!trips.length)
    return <Empty>No trips are published yet. Check back soon.</Empty>;

  const destinations = new Set(trips.map((t) => t.destination)).size;
  const seats = trips.reduce((sum, t) => sum + t.capacity - t.bookedSeats, 0);

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {trips.map((t, i) => (
          <TripCard
            key={t.id}
            trip={t}
            className={
              ['-rotate-2', 'rotate-1 lg:translate-y-8', '-rotate-1'][i % 3]
            }
          />
        ))}
      </div>

      <dl className="mt-24 grid grid-cols-3 divide-x divide-white/20 text-center">
        {[
          [trips.length, trips.length === 1 ? 'Trip listed' : 'Trips listed'],
          [destinations, destinations === 1 ? 'Destination' : 'Destinations'],
          [seats, seats === 1 ? 'Seat left' : 'Seats left'],
        ].map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse px-2">
            <dd className="font-display text-5xl tabular-nums sm:text-6xl">
              {value}
            </dd>
            <dt className="mt-1 text-sm text-white/70">{label}</dt>
          </div>
        ))}
      </dl>
    </>
  );
}

function TripsSkeleton() {
  return (
    <div
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading trips"
    >
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-96 animate-pulse rounded-2xl bg-white/25" />
      ))}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl bg-white/15 p-10 text-center text-white/85">
      {children}
    </p>
  );
}
