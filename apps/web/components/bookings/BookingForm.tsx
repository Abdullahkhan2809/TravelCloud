"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Input";
import { ErrorState } from "@/components/ui/States";
import { API } from "@/lib/api/client";
import { money } from "@/lib/utils";
import type { Booking } from "@/types/booking";
import type { TravelPackage } from "@/types/package";

export const bookingKey = (id: string) => `earthcon.booking.${id}`;

export default function BookingForm({ trip }: { trip: TravelPackage }) {
  const router = useRouter();
  const maxSeats = Math.min(50, trip.capacity - trip.bookedSeats);
  const [seats, setSeats] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // One key per checkout, so a double click or retry can't create two bookings.
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const total = Number(trip.price) * seats;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${API.bookings}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({
          packageId: trip.id,
          customerName: String(form.get("name")).trim(),
          customerEmail: String(form.get("email")).trim(),
          seats,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error([body.message].flat().join(", ") || "Booking failed. Please try again.");
      const booking = body as Booking;
      // shortcut: customers can't fetch a booking yet (GET /bookings/:id needs an agency token), so the confirmation page reads it from here
      sessionStorage.setItem(bookingKey(booking.id), JSON.stringify({ ...booking, startDate: trip.startDate, destination: trip.destination }));
      router.push(`/booking/confirmation/${booking.id}`);
    } catch (err) {
      setError((err as Error).message === "Failed to fetch" ? "We couldn't reach EarthCon. Check your connection and try again." : (err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <section className="rounded-2xl bg-white p-6">
          <h2 className="text-xl font-medium">Travellers</h2>
          <p className="mt-1 text-sm text-ink/70">How many seats do you need? {maxSeats} left on this trip.</p>
          <div className="mt-4 flex items-center gap-3">
            <Button variant="outline" size="sm" aria-label="Remove a traveller" disabled={seats <= 1} onClick={() => setSeats(seats - 1)}>
              <Minus className="size-4" aria-hidden />
            </Button>
            <output aria-live="polite" className="w-24 text-center text-lg font-medium tabular-nums">
              {seats} {seats === 1 ? "traveller" : "travellers"}
            </output>
            <Button variant="outline" size="sm" aria-label="Add a traveller" disabled={seats >= maxSeats} onClick={() => setSeats(seats + 1)}>
              <Plus className="size-4" aria-hidden />
            </Button>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl bg-white p-6">
          <div>
            <h2 className="text-xl font-medium">Lead traveller</h2>
            <p className="mt-1 text-sm text-ink/70">The agency sends the confirmation and trip details here.</p>
          </div>
          <Field label="Full name">
            <input name="name" required minLength={2} maxLength={100} autoComplete="name" className={inputClass} />
          </Field>
          <Field label="Email" hint="We only use this for this booking.">
            <input name="email" type="email" required autoComplete="email" className={inputClass} />
          </Field>
        </section>
      </div>

      <aside className="h-fit space-y-4 rounded-2xl bg-white p-6 shadow-sm lg:sticky lg:top-6">
        <h2 className="text-xl font-medium">Price summary</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-ink/70">{money(trip.price, trip.currency)} × {seats}</dt><dd className="tabular-nums">{money(total, trip.currency)}</dd></div>
          <div className="flex justify-between border-t border-ink/10 pt-3 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{money(total, trip.currency)}</dd></div>
        </dl>
        {error && <ErrorState>{error}</ErrorState>}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Booking…" : "Confirm booking"}
        </Button>
        <p className="text-center text-xs text-ink/60">No payment is taken now. You pay the agency once they confirm.</p>
      </aside>
    </form>
  );
}
