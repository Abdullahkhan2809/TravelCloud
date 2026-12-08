"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { initials } from "@/components/layout/Topbar";
import { inputClass } from "@/components/ui/Input";
import PageHeader from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Loading } from "@/components/ui/States";
import { useApi } from "@/hooks/useApi";
import { API, type Page } from "@/lib/api/client";
import { date, money } from "@/lib/utils";
import type { Booking } from "@/types/booking";

// There is no customer service: a customer is everyone who booked with the same email.
// shortcut: built from the latest 100 bookings, needs a customers endpoint once agencies pass that
export default function CustomersPage() {
  const [query, setQuery] = useState("");
  const { data, error, reload } = useApi<Page<Booking>>(`${API.bookings}/bookings?limit=100`);

  const byEmail = new Map<string, { name: string; email: string; bookings: number; spent: number; currency: string; last: string }>();
  for (const b of data?.items ?? []) {
    const key = b.customerEmail.toLowerCase();
    const c = byEmail.get(key) ?? { name: b.customerName, email: key, bookings: 0, spent: 0, currency: b.currency, last: b.createdAt };
    c.bookings += 1;
    if (b.status === "CONFIRMED") c.spent += Number(b.totalPrice);
    if (b.createdAt > c.last) c.last = b.createdAt;
    byEmail.set(key, c);
  }
  const q = query.trim().toLowerCase();
  const customers = [...byEmail.values()]
    .filter((c) => !q || `${c.name} ${c.email}`.toLowerCase().includes(q))
    .sort((a, b) => b.last.localeCompare(a.last));

  return (
    <>
      <PageHeader title="Customers">Everyone who has booked one of your trips.</PageHeader>
      <section className="rounded-2xl bg-white p-5">
        <label className="relative mb-5 block w-full sm:w-80">
          <span className="sr-only">Search customers</span>
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink/50" aria-hidden />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or email" className={`${inputClass} py-2 pl-10`} />
        </label>

        {error && <ErrorState onRetry={reload}>{error}</ErrorState>}
        {!data && !error && <Loading />}
        {data && customers.length === 0 && (
          <EmptyState title={q ? "No customers match" : "No customers yet"}>
            {q ? "Try another name or email." : "Customers appear here after their first booking."}
          </EmptyState>
        )}
        {customers.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead className="bg-cream text-sm">
                <tr>
                  {["Customer", "Bookings", "Confirmed spend", "Last booking"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {customers.map((c) => (
                  <tr key={c.email} className="hover:bg-cream/50">
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/customers/${encodeURIComponent(c.email)}`} className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold-soft text-sm font-semibold">{initials(c.name)}</span>
                        <span>
                          <span className="block font-medium hover:underline">{c.name}</span>
                          <span className="block text-sm text-ink/60">{c.email}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{c.bookings}</td>
                    <td className="px-4 py-3 tabular-nums">{money(c.spent, c.currency)}</td>
                    <td className="px-4 py-3">{date(c.last)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
