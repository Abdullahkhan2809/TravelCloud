"use client";

import Link from "next/link";
import { useState } from "react";
import { Search, XCircle } from "lucide-react";
import StatusBadge from "@/components/bookings/StatusBadge";
import { inputClass } from "@/components/ui/Input";
import ConfirmDialog from "@/components/ui/Modal";
import PageHeader from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Loading } from "@/components/ui/States";
import { useApi } from "@/hooks/useApi";
import { api, API, type Page } from "@/lib/api/client";
import { date, money } from "@/lib/utils";
import type { Booking, BookingStatus } from "@/types/booking";

const TABS: { label: string; value: "" | BookingStatus }[] = [
  { label: "All", value: "" },
  { label: "Pending", value: "PENDING" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Cancelled", value: "CANCELLED" },
];

export default function BookingsPage() {
  const [status, setStatus] = useState<"" | BookingStatus>("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const { data, error, reload } = useApi<Page<Booking>>(
    `${API.bookings}/bookings?limit=100${status ? `&status=${status}` : ""}`,
  );

  async function act(b: Booking, action: "confirm" | "cancel") {
    setBusyId(b.id);
    setActionError(null);
    try {
      await api(`${API.bookings}/bookings/${b.id}/${action}`, { method: "PATCH" });
      reload();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  const q = query.trim().toLowerCase();
  const shown = (data?.items ?? []).filter((b) => !q || `${b.customerName} ${b.customerEmail} ${b.packageTitle}`.toLowerCase().includes(q));

  return (
    <>
      <PageHeader title="Bookings">Confirm new requests and keep seat counts right.</PageHeader>

      <section className="rounded-2xl bg-white p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Booking status" className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-cream p-1">
            {TABS.map((t) => (
              <button
                key={t.label}
                role="tab"
                aria-selected={status === t.value}
                onClick={() => setStatus(t.value)}
                className={`rounded-lg px-4 py-1.5 text-sm ${status === t.value ? "bg-ink text-gold-soft" : "hover:bg-white"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search bookings</span>
            <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink/50" aria-hidden />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Customer, email or tour" className={`${inputClass} py-2 pl-10`} />
          </label>
        </div>

        {(error ?? actionError) && <div className="mb-4"><ErrorState onRetry={error ? reload : undefined}>{error ?? actionError}</ErrorState></div>}
        {!data && !error && <Loading />}
        {data && shown.length === 0 && (
          <EmptyState title={query || status ? "No bookings match" : "No bookings yet"}>
            {query || status ? "Try another search or status." : "Bookings appear here as soon as customers book a published package."}
          </EmptyState>
        )}

        {data && shown.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead className="bg-cream text-sm">
                <tr>
                  {["Customer", "Tour", "Seats", "Amount", "Booked on", "Status", ""].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {shown.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/bookings/${b.id}`} className="font-medium hover:underline">{b.customerName}</Link>
                      <p className="text-sm text-ink/60">{b.customerEmail}</p>
                    </td>
                    <td className="max-w-56 truncate px-4 py-3">{b.packageTitle}</td>
                    <td className="px-4 py-3">{b.seats}</td>
                    <td className="px-4 py-3">{money(b.totalPrice, b.currency)}</td>
                    <td className="px-4 py-3">{date(b.createdAt)}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {b.status === "PENDING" && (
                          <button
                            disabled={busyId === b.id}
                            onClick={() => act(b, "confirm")}
                            className="rounded-full bg-ink px-4 py-1.5 text-sm text-gold-soft hover:bg-black disabled:opacity-50"
                          >
                            Confirm
                          </button>
                        )}
                        {b.status !== "CANCELLED" && (
                          <button
                            disabled={busyId === b.id}
                            onClick={() => setToCancel(b)}
                            className="rounded-full border border-ink/20 px-4 py-1.5 text-sm hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={toCancel !== null}
        title="Cancel this booking?"
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        icon={<XCircle className="size-6 text-red-600" aria-hidden />}
        onClose={() => setToCancel(null)}
        onConfirm={() => {
          if (toCancel) act(toCancel, "cancel");
          setToCancel(null);
        }}
      >
        {toCancel && `${toCancel.customerName}'s ${toCancel.seats} ${toCancel.seats === 1 ? "seat goes" : "seats go"} back on sale. This can't be undone.`}
      </ConfirmDialog>
    </>
  );
}
