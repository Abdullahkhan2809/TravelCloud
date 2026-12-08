"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { XCircle } from "lucide-react";
import StatusBadge from "@/components/bookings/StatusBadge";
import Button, { buttonClass } from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/Modal";
import PageHeader from "@/components/ui/PageHeader";
import { ErrorState, Loading } from "@/components/ui/States";
import { useApi } from "@/hooks/useApi";
import { api, API } from "@/lib/api/client";
import { date, money } from "@/lib/utils";
import type { Booking } from "@/types/booking";

type Detail = Booking & { confirmedAt?: string | null; cancelledAt?: string | null };

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: b, error, reload } = useApi<Detail>(`${API.bookings}/bookings/${id}`);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function act(action: "confirm" | "cancel") {
    setBusy(true);
    setActionError(null);
    try {
      await api(`${API.bookings}/bookings/${id}/${action}`, { method: "PATCH" });
      reload();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const crumbs = [{ href: "/dashboard/bookings", label: "Bookings" }];
  if (error) return <><PageHeader title="Booking" crumbs={crumbs} /><ErrorState onRetry={reload}>{error}</ErrorState></>;
  if (!b) return <><PageHeader title="Booking" crumbs={crumbs} /><Loading /></>;

  return (
    <>
      <PageHeader
        title={`Booking ${b.id.slice(0, 8).toUpperCase()}`}
        crumbs={crumbs}
        action={
          <div className="flex gap-2">
            {b.status !== "CANCELLED" && <Button variant="danger" disabled={busy} onClick={() => setConfirmCancel(true)}>Cancel booking</Button>}
            {b.status === "PENDING" && <Button disabled={busy} onClick={() => act("confirm")}>{busy ? "Saving…" : "Confirm booking"}</Button>}
          </div>
        }
      >
        Booked on {date(b.createdAt)}
      </PageHeader>

      {actionError && <div className="mb-4"><ErrorState>{actionError}</ErrorState></div>}

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <section className="rounded-2xl bg-white p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-medium">Trip</h2>
            <StatusBadge status={b.status} />
          </div>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2">
            <Item label="Package"><Link href={`/dashboard/packages/${b.packageId}/edit`} className="hover:underline">{b.packageTitle}</Link></Item>
            <Item label="Seats">{b.seats}</Item>
            <Item label="Price per seat">{money(b.unitPrice, b.currency)}</Item>
            <Item label="Total"><span className="text-lg font-semibold">{money(b.totalPrice, b.currency)}</span></Item>
            {b.confirmedAt && <Item label="Confirmed on">{date(b.confirmedAt)}</Item>}
            {b.cancelledAt && <Item label="Cancelled on">{date(b.cancelledAt)}</Item>}
          </dl>
        </section>

        <section className="h-fit rounded-2xl bg-white p-6">
          <h2 className="text-xl font-medium">Customer</h2>
          <dl className="mt-5 space-y-4">
            <Item label="Name">{b.customerName}</Item>
            <Item label="Email"><a href={`mailto:${b.customerEmail}`} className="break-all hover:underline">{b.customerEmail}</a></Item>
          </dl>
          <Link href={`/dashboard/customers/${encodeURIComponent(b.customerEmail)}`} className={`${buttonClass("outline", "sm")} mt-5 w-full`}>
            All bookings by this customer
          </Link>
        </section>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this booking?"
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        icon={<XCircle className="size-6 text-red-600" aria-hidden />}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() => {
          setConfirmCancel(false);
          act("cancel");
        }}
      >
        {b.customerName}&apos;s {b.seats} {b.seats === 1 ? "seat goes" : "seats go"} back on sale. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-ink/60">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
