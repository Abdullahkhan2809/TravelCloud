import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, Users } from "lucide-react";
import { cover, date, money } from "@/lib/utils";
import type { TravelPackage } from "@/types/package";

// Public-facing package card (landing, /packages, similar trips): a white
// print-style frame around the cover, like a photo pinned to a board.
export default function TripCard({ trip: t, className = "" }: { trip: TravelPackage; className?: string }) {
  const seatsLeft = t.capacity - t.bookedSeats;
  return (
    <article className={`group relative flex flex-col rounded-2xl bg-white p-2 text-ink shadow-lg shadow-horizon-deep/10 transition duration-300 hover:-translate-y-1 hover:rotate-0 hover:shadow-xl ${className}`}>
      <div className="relative flex h-44 items-end rounded-xl p-4 text-white" style={{ background: cover(t.destination, t.coverImageUrl) }}>
        <span className="absolute top-3 left-3 grid size-8 place-items-center rounded-full bg-white/90 text-ink transition-transform group-hover:rotate-45" aria-hidden>
          <ArrowUpRight className="size-4" />
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-sm backdrop-blur">
          <MapPin className="size-4" aria-hidden />
          {t.destination}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-3 pt-4 pb-3">
        <h3 className="text-lg font-semibold">
          {/* Stretched link: the whole card is clickable. */}
          <Link href={`/packages/${t.id}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-horizon">
            {t.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-ink/65">{t.description}</p>
        <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/65">
          <div className="flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden />
            <dt className="sr-only">Starts</dt>
            <dd>
              {date(t.startDate)} · {t.durationDays} {t.durationDays === 1 ? "day" : "days"}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="size-4" aria-hidden />
            <dt className="sr-only">Seats left</dt>
            <dd className={seatsLeft > 0 ? "" : "font-medium text-rose-700"}>{seatsLeft > 0 ? `${seatsLeft} seats left` : "Sold out"}</dd>
          </div>
        </dl>
        <p className="mt-auto pt-4 text-right text-xl font-semibold tabular-nums">
          {money(t.price, t.currency)}
          <span className="text-sm font-normal text-ink/55"> / person</span>
        </p>
      </div>
    </article>
  );
}
