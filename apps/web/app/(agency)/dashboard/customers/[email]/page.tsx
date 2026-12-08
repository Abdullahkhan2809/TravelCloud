"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Mail } from "lucide-react";
import StatusBadge from "@/components/bookings/StatusBadge";
import { initials } from "@/components/layout/Topbar";
import { buttonClass } from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Loading } from "@/components/ui/States";
import { useApi } from "@/hooks/useApi";
import { API, type Page } from "@/lib/api/client";
import { date, money } from "@/lib/utils";
import type { Booking } from "@/types/booking";

export default function CustomerPage() {
  const email = decodeURIComponent(useParams<{ email: string }>().email).toLowerCase();
  const { data, error, reload } = useApi<Page<Booking>>(`${API.bookings}/bookings?limit=100`);
  const bookings = (data?.items ?? []).filter((b) => b.customerEmail.toLowerCase() === email);
  const name = bookings[0]?.customerName ?? email;
  const spent = bookings.filter((b) => b.status === "CONFIRMED").reduce((s, b) => s + Number(b.totalPrice), 0);
  const crumbs = [{ href: "/dashboard/customers", label: "Customers" }];

  if (error) return <><PageHeader title="Customer" crumbs={crumbs} /><ErrorState onRetry={reload}>{error}</ErrorState></>;
  if (!data) return <><PageHeader title="Customer" crumbs={crumbs} /><Loading /></>;

  return (
    <>
      <PageHeader
        title={name}
        crumbs={crumbs}
        action={<a href={`mailto:${email}`} className={buttonClass("outline", "sm")}><Mail className="size-4" aria-hidden /> Email customer</a>}
      >
        {email}
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <section className="h-fit rounded-2xl bg-white p-6 text-center">
          <span className="mx-auto grid size-20 place-items-center rounded-full bg-forest text-2xl font-semibold text-gold-soft">{initials(name)}</span>
          <dl className="mt-6 grid grid-cols-2 gap-4 text-left">
            <div><dt className="text-sm text-ink/60">Bookings</dt><dd className="text-2xl font-semibold tabular-nums">{bookings.length}</dd></div>
            <div><dt className="text-sm text-ink/60">Confirmed spend</dt><dd className="text-2xl font-semibold tabular-nums">{money(spent, bookings[0]?.currency)}</dd></div>
          </dl>
        </section>

        <section className="rounded-2xl bg-white p-5">
          <h2 className="mb-4 text-xl font-medium">Booking history</h2>
          {bookings.length === 0 ? (
            <EmptyState title="No bookings found">This customer has no bookings in your latest 100.</EmptyState>
          ) : (
            <ul className="divide-y divide-ink/10">
              {bookings.map((b) => (
                <li key={b.id}>
                  <Link href={`/dashboard/bookings/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-3 hover:bg-cream/60">
                    <span>
                      <span className="block font-medium">{b.packageTitle}</span>
                      <span className="block text-sm text-ink/60">{date(b.createdAt)} · {b.seats} {b.seats === 1 ? "seat" : "seats"}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="tabular-nums">{money(b.totalPrice, b.currency)}</span>
                      <StatusBadge status={b.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
