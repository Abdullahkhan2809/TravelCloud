import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import BookingForm from "@/components/bookings/BookingForm";
import Navbar from "@/components/layout/Navbar";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/States";
import { getPublished } from "@/lib/api/packages";
import { cover, date } from "@/lib/utils";

export default function CheckoutPage({ params }: PageProps<"/booking/[packageId]">) {
  return (
    <main className="min-h-screen bg-paper pb-20">
      <Navbar />
      <Suspense fallback={<div className="mx-auto max-w-6xl px-5 sm:px-8"><Skeleton className="h-96" /></div>}>
        <Checkout params={params} />
      </Suspense>
    </main>
  );
}

async function Checkout({ params }: { params: Promise<{ packageId: string }> }) {
  const { packageId } = await params;
  const trip = await getPublished(packageId);
  if (!trip) notFound();
  const soldOut = trip.capacity <= trip.bookedSeats;

  return (
    <div className="mx-auto max-w-6xl px-5 pt-4 sm:px-8">
      <Link href={`/packages/${trip.id}`} className="inline-flex items-center gap-1.5 text-sm text-ink/70 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Back to trip
      </Link>
      <h1 className="mt-3 text-5xl font-display tracking-tight">Book your trip</h1>

      <div className="mt-6 mb-6 flex items-center gap-4 rounded-2xl bg-white p-4">
        <span className="size-16 shrink-0 rounded-xl" style={{ background: cover(trip.destination, trip.coverImageUrl) }} aria-hidden />
        <div>
          <p className="font-medium">{trip.title}</p>
          <p className="flex flex-wrap gap-x-4 text-sm text-ink/70">
            <span className="inline-flex items-center gap-1"><MapPin className="size-4" aria-hidden /> {trip.destination}</span>
            <span className="inline-flex items-center gap-1"><CalendarDays className="size-4" aria-hidden /> {date(trip.startDate)} – {date(trip.endDate)}</span>
          </p>
        </div>
      </div>

      {soldOut ? (
        <div className="rounded-2xl bg-white">
          <EmptyState title="This trip is full" action={<Link href="/packages" className={buttonClass("primary", "sm")}>Find another trip</Link>}>
            All seats have been booked.
          </EmptyState>
        </div>
      ) : (
        <BookingForm trip={trip} />
      )}
    </div>
  );
}
