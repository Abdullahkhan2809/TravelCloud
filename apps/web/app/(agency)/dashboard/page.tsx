"use client";

import Link from "next/link";
import { ArrowUpRight, MapPin, Plus } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import { ErrorState, Loading } from "@/components/ui/States";
import Card from "@/components/ui/Card";
import StatusBadge from "@/components/bookings/StatusBadge";
import { useApi } from "@/hooks/useApi";
import { API, type Page } from "@/lib/api/client";
import { cover, money } from "@/lib/utils";
import type { Booking } from "@/types/booking";
import type { TravelPackage } from "@/types/package";

// shortcut: stats are computed in the browser from the latest 100 rows, add a stats endpoint once agencies exceed that
export default function DashboardPage() {
  const packages = useApi<Page<TravelPackage>>(`${API.packages}/packages/mine?limit=100`);
  const bookings = useApi<Page<Booking>>(`${API.bookings}/bookings?limit=100`);
  const error = packages.error ?? bookings.error;

  const header = (
    <PageHeader
      title="Overview"
      action={
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/bookings" className={buttonClass("outline", "sm")}>Review bookings</Link>
          <Link href="/dashboard/packages/new" className={buttonClass("primary", "sm")}><Plus className="size-4" aria-hidden /> New package</Link>
        </div>
      }
    />
  );
  if (error) return <>{header}<ErrorState onRetry={() => { packages.reload(); bookings.reload(); }}>{error}</ErrorState></>;
  if (!packages.data || !bookings.data) return <>{header}<Loading /></>;

  const pkgs = packages.data.items;
  const bks = bookings.data.items;
  const currency = bks[0]?.currency ?? pkgs[0]?.currency ?? "PKR";
  const confirmed = bks.filter((b) => b.status === "CONFIRMED");
  const revenue = confirmed.reduce((sum, b) => sum + Number(b.totalPrice), 0);
  const pendingRevenue = bks
    .filter((b) => b.status === "PENDING")
    .reduce((sum, b) => sum + Number(b.totalPrice), 0);

  const byDestination = new Map<string, number>();
  for (const p of pkgs) byDestination.set(p.destination, (byDestination.get(p.destination) ?? 0) + p.bookedSeats);
  const destinations = [...byDestination].sort((a, b) => b[1] - a[1]);

  const months = lastMonths(6);
  for (const b of confirmed) {
    const m = months.find((x) => x.key === b.createdAt.slice(0, 7));
    if (m) m.total += Number(b.totalPrice);
  }
  const maxMonth = Math.max(1, ...months.map((m) => m.total));

  return (
    <>
      {header}

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1fr_1fr_1.25fr]">
        <Stat tone="gold" title="Total Bookings" value={String(bookings.data.total)} note={`Pending: ${bks.filter((b) => b.status === "PENDING").length}`} href="/dashboard/bookings" />
        <Stat title="Total Packages" value={`${packages.data.total} ${packages.data.total === 1 ? "Tour" : "Tours"}`} note={`Published: ${pkgs.filter((p) => p.status === "PUBLISHED").length}`} href="/dashboard/packages" />
        <Stat title="Total Revenue" value={money(revenue, currency)} note={`Pending: ${money(pendingRevenue, currency)}`} href="/dashboard/bookings" />
        <Stat title="Destinations" value={String(destinations.length)} note={`${pkgs.reduce((s, p) => s + p.bookedSeats, 0)} seats booked`} href="/dashboard/packages" />

        <Card title="Hot Destinations" className="lg:row-span-2">
          {destinations.length === 0 && <Empty text="No packages yet" />}
          <ul className="space-y-3">
            {destinations.slice(0, 7).map(([name, seats]) => (
              <li key={name} className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-gold/40 bg-gold-soft/50">
                  <MapPin className="size-5 text-forest" aria-hidden />
                </span>
                <span className="flex-1 truncate">{name}</span>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm text-emerald-700">{seats} seats</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Total Earnings" className="lg:col-span-2" action={<span className="text-sm text-ink/60">Confirmed, last 6 months</span>}>
          <div className="flex h-48 items-end gap-3">
            {months.map((m) => (
              <div key={m.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="text-xs text-ink/60">{m.total ? money(m.total, currency) : ""}</span>
                <div
                  className="w-full max-w-14 rounded-t-xl bg-gradient-to-t from-ink to-ink/70 even:from-gold even:to-gold-soft"
                  style={{ height: `${Math.max(4, (m.total / maxMonth) * 100)}%` }}
                />
                <span className="text-sm">{m.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Bookings" href="/dashboard/bookings" className="lg:col-span-2">
          {bks.length === 0 ? (
            <Empty text="No bookings yet" />
          ) : (
            <table className="w-full text-left">
              <thead className="bg-cream text-sm">
                <tr>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Tour</th>
                  <th className="px-3 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {bks.slice(0, 5).map((b) => (
                  <tr key={b.id}>
                    <td className="px-3 py-2.5">{b.customerName}</td>
                    <td className="max-w-40 truncate px-3 py-2.5">{b.packageTitle}</td>
                    <td className="px-3 py-2.5 text-right">{money(b.totalPrice, b.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <Card title="Total Packages" href="/dashboard/packages" className="mt-4">
        {pkgs.length === 0 ? (
          <Empty text="No packages yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-cream text-sm">
                <tr>
                  {["Tour Name", "Destination", "Duration", "Price", "Seats", "Status"].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {pkgs.slice(0, 5).map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/packages/${p.id}/edit`} className="flex items-center gap-3 hover:underline">
                        <span className="size-9 shrink-0 rounded-full" style={{ background: cover(p.destination, p.coverImageUrl) }} />
                        {p.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{p.destination}</td>
                    <td className="px-4 py-3">{p.durationDays} Days</td>
                    <td className="px-4 py-3">{money(p.price, p.currency)}</td>
                    <td className="px-4 py-3">{p.bookedSeats} / {p.capacity}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

function Stat({ title, value, note, href, tone }: { title: string; value: string; note: string; href: string; tone?: "gold" }) {
  return (
    <div className={`relative rounded-[1.75rem] p-5 ${tone ? "bg-gold-soft text-ink" : "bg-ink text-white"}`}>
      <p className="pr-12 text-xl">{title}</p>
      <p className="mt-6 truncate text-3xl font-medium">{value}</p>
      <p className={`mt-1 text-sm ${tone ? "text-ink/70" : "text-white/70"}`}>{note}</p>
      <Link
        href={href}
        aria-label={`Open ${title}`}
        className="absolute right-0 top-0 grid size-12 place-items-center rounded-full border border-ink/15 bg-cream text-ink outline-8 outline-[#f1efe9] hover:bg-gold-soft"
      >
        <ArrowUpRight className="size-5" aria-hidden />
      </Link>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-6 text-center text-ink/50">{text}</p>;
}

function lastMonths(n: number) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - 1 - i), 1));
    return {
      key: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString("en", { month: "short", timeZone: "UTC" }),
      total: 0,
    };
  });
}
