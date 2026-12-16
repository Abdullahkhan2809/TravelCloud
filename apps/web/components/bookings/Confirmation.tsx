"use client";

import Link from "next/link";
import { use, useSyncExternalStore } from "react";
import { CheckCircle2, Mail } from "lucide-react";
import { bookingKey } from "@/components/bookings/BookingForm";
import StatusBadge from "@/components/bookings/StatusBadge";
import { buttonClass } from "@/components/ui/Button";
import { date, money } from "@/lib/utils";
import type { Booking } from "@/types/booking";

type Saved = Booking & { startDate: string; destination: string };
const noop = () => () => {};

export default function Confirmation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const raw = useSyncExternalStore(noop, () => sessionStorage.getItem(bookingKey(id)), () => undefined);
  const booking = raw == null ? raw : (JSON.parse(raw) as Saved);

  return (
    <>
        {booking === undefined ? null : booking === null ? (
          <div className="rounded-2xl bg-white p-8 text-center">
            <Mail className="mx-auto size-8 text-gold" aria-hidden />
            <h1 className="mt-3 font-display text-4xl">Check your email</h1>
            <p className="mt-2 text-ink/70">
              Booking details are shown once, right after you book. Your confirmation email has everything, including reference <span className="font-mono text-sm">{id.slice(0, 8).toUpperCase()}</span>.
            </p>
            <Link href="/packages" className={`${buttonClass("primary")} mt-6`}>Find another trip</Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white">
            <div className="bg-forest p-8 text-cream">
              <CheckCircle2 className="size-10 text-gold-soft" aria-hidden />
              <h1 className="mt-3 font-display text-4xl">Booking received</h1>
              <p className="mt-1 text-cream/80">Thanks, {booking.customerName.split(" ")[0]}. The agency will confirm your seats soon.</p>
            </div>
            <dl className="grid gap-4 p-8 sm:grid-cols-2">
              <Item label="Reference"><span className="font-mono">{booking.id.slice(0, 8).toUpperCase()}</span></Item>
              <Item label="Status"><StatusBadge status={booking.status} /></Item>
              <Item label="Trip">{booking.packageTitle}</Item>
              <Item label="Departs">{date(booking.startDate)} · {booking.destination}</Item>
              <Item label="Travellers">{booking.seats}</Item>
              <Item label="Total">{money(booking.totalPrice, booking.currency)}</Item>
              <Item label="Booked on">{date(booking.createdAt)}</Item>
              <Item label="Email">{booking.customerEmail}</Item>
            </dl>
            <div className="border-t border-ink/10 p-8">
              <h2 className="font-medium">What happens next</h2>
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-ink/75">
                <li>The agency reviews your booking, usually within a day.</li>
                <li>You get an email when it is confirmed, with payment and meeting details.</li>
                <li>Keep your reference handy if you contact the agency.</li>
              </ol>
              <Link href="/packages" className={`${buttonClass("outline")} mt-6`}>Explore more trips</Link>
            </div>
          </div>
        )}
    </>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-ink/60">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  );
}
