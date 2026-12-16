import Link from "next/link";
import { Pencil } from "lucide-react";
import StatusBadge from "@/components/bookings/StatusBadge";
import { cover, money } from "@/lib/utils";
import type { TravelPackage } from "@/types/package";

export default function PackageCard({ pkg }: { pkg: TravelPackage }) {
  const nights = Math.max(0, pkg.durationDays - 1);
  return (
    <article
      className="relative flex aspect-[4/4.3] flex-col justify-end overflow-hidden rounded-[1.75rem] text-white"
      style={{ background: cover(pkg.destination, pkg.coverImageUrl) }}
    >
      <div className="absolute left-4 top-4">
        <StatusBadge status={pkg.status} />
      </div>
      <Link
        href={`/dashboard/packages/${pkg.id}/edit`}
        aria-label={`Edit ${pkg.title}`}
        className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/25 backdrop-blur hover:bg-white/40"
      >
        <Pencil className="size-4" aria-hidden />
      </Link>

      <div className="space-y-1.5 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-4 pt-16">
        <div className="flex justify-between gap-2 font-medium">
          <h3 className="truncate">{pkg.title}</h3>
          <span>{money(pkg.price, pkg.currency)}</span>
        </div>
        <p className="truncate text-sm text-white/80">{pkg.destination}</p>
        <div className="flex justify-between pt-2 text-sm">
          <span>
            {pkg.durationDays} Days / {nights} Nights
          </span>
          <span>
            {pkg.bookedSeats}/{pkg.capacity} Booked
          </span>
        </div>
      </div>
    </article>
  );
}
