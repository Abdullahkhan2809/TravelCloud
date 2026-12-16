import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import TripCard from "@/components/packages/TripCard";
import { buttonClass } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/Input";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { listPublished } from "@/lib/api/packages";
import type { TravelPackage } from "@/types/package";

type Search = { destination?: string; sort?: string; maxPrice?: string; duration?: string; page?: string };

const PER_PAGE = 9;
const SORTS: Record<string, [string, (a: TravelPackage, b: TravelPackage) => number]> = {
  soonest: ["Soonest departure", (a, b) => a.startDate.localeCompare(b.startDate)],
  "price-asc": ["Price: low to high", (a, b) => Number(a.price) - Number(b.price)],
  "price-desc": ["Price: high to low", (a, b) => Number(b.price) - Number(a.price)],
  shortest: ["Shortest first", (a, b) => a.durationDays - b.durationDays],
};
const DURATIONS: Record<string, [string, (d: number) => boolean]> = {
  short: ["Up to 3 days", (d) => d <= 3],
  week: ["4 to 7 days", (d) => d >= 4 && d <= 7],
  long: ["8 days or more", (d) => d >= 8],
};

export default function ExplorePage({ searchParams }: PageProps<"/packages">) {
  return (
    <main className="min-h-screen bg-paper">
      <Navbar />
      <div className="mx-auto max-w-6xl px-5 pt-8 sm:px-8">
        <p className="text-sm font-medium tracking-wide text-gold uppercase">Explore</p>
        <h1 className="mt-2 text-5xl font-display tracking-tight sm:text-6xl">Find your next trip</h1>
        <Suspense fallback={<ResultsSkeleton />}>
          <Results searchParams={searchParams as Promise<Search>} />
        </Suspense>
      </div>
      <Footer />
    </main>
  );
}

async function Results({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const sort = SORTS[sp.sort ?? ""] ? sp.sort! : "soonest";
  const maxPrice = Number(sp.maxPrice) || undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  let trips: TravelPackage[];
  try {
    // shortcut: price, duration and sort are applied to the first 100 matches here, move them to the package API when listings grow
    trips = (await listPublished({ destination: sp.destination, limit: 100 })).items;
  } catch {
    return <div className="mt-8"><ErrorState>We couldn&apos;t load trips right now. Please refresh in a moment.</ErrorState></div>;
  }

  const filtered = trips
    .filter((t) => !maxPrice || Number(t.price) <= maxPrice)
    .filter((t) => !DURATIONS[sp.duration ?? ""] || DURATIONS[sp.duration!][1](t.durationDays))
    // Sold-out trips go last whatever the sort.
    .sort((a, b) => Number(a.capacity <= a.bookedSeats) - Number(b.capacity <= b.bookedSeats) || SORTS[sort][1](a, b));
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const shown = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const hasFilters = Boolean(sp.destination || maxPrice || sp.duration);
  const pageHref = (p: number) => `/packages?${new URLSearchParams({ ...sp, page: String(p) } as Record<string, string>)}`;

  return (
    <>
      <form action="/packages" role="search" className="mt-8 grid gap-3 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <label className="relative">
          <span className="sr-only">Destination</span>
          <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink/50" aria-hidden />
          <input name="destination" defaultValue={sp.destination} placeholder="Search a destination" className={`${inputClass} pl-10`} />
        </label>
        <label>
          <span className="sr-only">Duration</span>
          <select name="duration" defaultValue={sp.duration ?? ""} className={inputClass}>
            <option value="">Any length</option>
            {Object.entries(DURATIONS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Maximum price per person</span>
          <input name="maxPrice" type="number" min={0} step={1000} defaultValue={sp.maxPrice} placeholder="Max price" className={inputClass} />
        </label>
        <label>
          <span className="sr-only">Sort by</span>
          <select name="sort" defaultValue={sort} className={inputClass}>
            {Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
        <button className={buttonClass("primary")}>Apply</button>
      </form>

      <div className="mt-6 mb-4 flex items-center justify-between text-sm text-ink/70">
        <p aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "trip" : "trips"}
          {sp.destination && <> matching &ldquo;{sp.destination}&rdquo;</>}
        </p>
        {hasFilters && <Link href="/packages" className="font-medium text-forest hover:underline">Clear filters</Link>}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl bg-white">
          <EmptyState
            title={hasFilters ? "No trips match these filters" : "No trips are published yet"}
            action={hasFilters && <Link href="/packages" className={buttonClass("outline", "sm")}>Show all trips</Link>}
          >
            {hasFilters ? "Try another destination or a higher budget." : "Agencies are adding trips. Check back soon."}
          </EmptyState>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((t) => <TripCard key={t.id} trip={t} />)}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-10 flex justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={pageHref(p)}
              aria-current={p === page ? "page" : undefined}
              className={`grid size-10 place-items-center rounded-xl ${p === page ? "bg-ink text-gold-soft" : "bg-white hover:bg-gold-soft"}`}
            >
              {p}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div role="status" aria-label="Loading trips">
      <Skeleton className="mt-8 h-20" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-96 rounded-[1.75rem]" />)}
      </div>
    </div>
  );
}
