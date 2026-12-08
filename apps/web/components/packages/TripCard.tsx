import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, Users } from "lucide-react";
import { coverGradient, date, money } from "@/lib/utils";
import type { TravelPackage } from "@/types/package";

// Public-facing package card (landing, /packages, similar trips).
export default function TripCard({ trip: t, className = "" }: { trip: TravelPackage; className?: string }) {
  const seatsLeft = t.capacity - t.bookedSeats;
  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-[1.75rem] bg-white transition hover:shadow-lg ${className}`}>
      <div className="flex h-44 items-end p-5 text-white" style={{ background: coverGradient(t.destination) }}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-sm backdrop-blur">
          <MapPin className="size-4" aria-hidden />
          {t.destination}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-semibold">
          {/* Stretched link: the whole card is clickable, the button is visual. */}
          <Link href={`/packages/${t.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {t.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-ink/70">{t.description}</p>
        <dl className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/70">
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
            <dd>{seatsLeft > 0 ? `${seatsLeft} seats left` : "Sold out"}</dd>
          </div>
        </dl>
        <div className="mt-auto flex items-center justify-between pt-5">
          <p className="text-2xl font-semibold tabular-nums">
            {money(t.price, t.currency)}
            <span className="text-sm font-normal text-ink/60"> / person</span>
          </p>
          <span
            aria-hidden
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm ${seatsLeft > 0 ? "bg-ink text-gold-soft group-hover:bg-black" : "bg-cream text-ink/60"}`}
          >
            {seatsLeft > 0 ? (
              <>
                View trip <ArrowUpRight className="size-4" />
              </>
            ) : (
              "Sold out"
            )}
          </span>
        </div>
      </div>
    </article>
  );
}
