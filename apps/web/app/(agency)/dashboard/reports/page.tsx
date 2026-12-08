"use client";

import { useState } from "react";
import { Field, inputClass } from "@/components/ui/Input";
import PageHeader from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Loading } from "@/components/ui/States";
import { useApi } from "@/hooks/useApi";
import { API, type Page } from "@/lib/api/client";
import { money } from "@/lib/utils";
import type { Booking } from "@/types/booking";
import type { TravelPackage } from "@/types/package";

const iso = (d: Date) => d.toISOString().slice(0, 10);

// shortcut: reports are computed in the browser from the latest 100 bookings and packages, add a reporting endpoint past that
export default function ReportsPage() {
  const [from, setFrom] = useState(() => iso(new Date(Date.now() - 90 * 864e5)));
  const [to, setTo] = useState(() => iso(new Date()));
  const bookings = useApi<Page<Booking>>(`${API.bookings}/bookings?limit=100`);
  const packages = useApi<Page<TravelPackage>>(`${API.packages}/packages/mine?limit=100`);
  const error = bookings.error ?? packages.error;

  const header = (
    <PageHeader
      title="Reports"
      action={
        <div className="flex gap-3">
          <Field label="From"><input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={`${inputClass} py-2`} /></Field>
          <Field label="To"><input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={`${inputClass} py-2`} /></Field>
        </div>
      }
    >
      Bookings made between the selected dates.
    </PageHeader>
  );

  if (error) return <>{header}<ErrorState onRetry={() => { bookings.reload(); packages.reload(); }}>{error}</ErrorState></>;
  if (!bookings.data || !packages.data) return <>{header}<Loading /></>;

  const inRange = bookings.data.items.filter((b) => b.createdAt.slice(0, 10) >= from && b.createdAt.slice(0, 10) <= to);
  const currency = inRange[0]?.currency ?? "PKR";
  const sum = (list: Booking[]) => list.reduce((s, b) => s + Number(b.totalPrice), 0);
  const by = (status: Booking["status"]) => inRange.filter((b) => b.status === status);
  const confirmed = by("CONFIRMED"), pending = by("PENDING"), cancelled = by("CANCELLED");

  const perPackage = packages.data.items
    .map((p) => {
      const list = inRange.filter((b) => b.packageId === p.id);
      return { p, bookings: list.length, revenue: sum(list.filter((b) => b.status === "CONFIRMED")), fill: p.capacity ? p.bookedSeats / p.capacity : 0 };
    })
    .sort((a, b) => b.revenue - a.revenue || b.bookings - a.bookings);

  const segments = [
    { label: "Confirmed", list: confirmed, color: "bg-forest" },
    { label: "Pending", list: pending, color: "bg-gold" },
    { label: "Cancelled", list: cancelled, color: "bg-red-400" },
  ];

  return (
    <>
      {header}
      {inRange.length === 0 ? (
        <section className="rounded-2xl bg-white"><EmptyState title="No bookings in this period">Pick a wider date range.</EmptyState></section>
      ) : (
        <div className="space-y-4">
          <section className="grid gap-4 rounded-2xl bg-white p-6 md:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="text-sm font-medium tracking-wide text-ink/60 uppercase">Confirmed revenue</p>
              <p className="mt-1 text-5xl font-semibold tracking-tight tabular-nums">{money(sum(confirmed), currency)}</p>
              <p className="mt-2 text-ink/70">
                {money(sum(pending), currency)} more waiting on {pending.length} pending {pending.length === 1 ? "booking" : "bookings"}.
              </p>
            </div>
            <div>
              <p className="text-sm text-ink/60">{inRange.length} {inRange.length === 1 ? "booking" : "bookings"} by status</p>
              <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-cream" role="img" aria-label={segments.map((s) => `${s.label} ${s.list.length}`).join(", ")}>
                {segments.map((s) => s.list.length > 0 && <span key={s.label} className={s.color} style={{ width: `${(s.list.length / inRange.length) * 100}%` }} />)}
              </div>
              <ul className="mt-3 space-y-1 text-sm">
                {segments.map((s) => (
                  <li key={s.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${s.color}`} aria-hidden />{s.label}</span>
                    <span className="tabular-nums">{s.list.length}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-5">
            <h2 className="mb-4 text-xl font-medium">Package performance</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead className="bg-cream text-sm">
                  <tr>
                    {["Package", "Bookings", "Confirmed revenue", "Seats filled"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {perPackage.map(({ p, bookings: n, revenue, fill }) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3"><p className="font-medium">{p.title}</p><p className="text-sm text-ink/60">{p.destination}</p></td>
                      <td className="px-4 py-3 tabular-nums">{n}</td>
                      <td className="px-4 py-3 tabular-nums">{money(revenue, p.currency)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="h-2 w-24 overflow-hidden rounded-full bg-cream"><span className="block h-full bg-forest" style={{ width: `${Math.min(100, fill * 100)}%` }} /></span>
                          <span className="text-sm tabular-nums">{p.bookedSeats}/{p.capacity}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
