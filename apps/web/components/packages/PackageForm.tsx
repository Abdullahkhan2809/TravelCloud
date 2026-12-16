"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Plus, Trash2 } from "lucide-react";
import StatusBadge from "@/components/bookings/StatusBadge";
import ConfirmDialog from "@/components/ui/Modal";
import { api, API } from "@/lib/api/client";
import { cover, money } from "@/lib/utils";
import type { TravelPackage } from "@/types/package";

type Day = { title: string; description: string; location: string };

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

const field =
  "w-full rounded-xl border border-ink/15 bg-white/70 px-5 py-3 outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

export default function PackageForm({ initial }: { initial?: TravelPackage }) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [f, setF] = useState({
    title: initial?.title ?? "",
    slug: initial?.slug ?? "",
    destination: initial?.destination ?? "",
    price: initial ? String(Number(initial.price)) : "",
    currency: initial?.currency ?? "PKR",
    durationDays: String(initial?.durationDays ?? 3),
    startDate: initial?.startDate.slice(0, 10) ?? "",
    capacity: String(initial?.capacity ?? 20),
    description: initial?.description ?? "",
    coverImageUrl: initial?.coverImageUrl ?? "",
  });
  const [days, setDays] = useState<Day[]>(
    initial?.itinerary.map((d) => ({ title: d.title, description: d.description ?? "", location: d.location ?? "" })) ?? [],
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => {
    const value = e.target.value;
    setF((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "title" && !slugTouched && { slug: slugify(value) }),
    }));
  };

  const durationDays = Number(f.durationDays) || 0;

  async function run(action: () => Promise<unknown>, then: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
      router.push(then);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (days.length > durationDays) {
      setError(`Itinerary has ${days.length} days but the trip is ${durationDays} days.`);
      return;
    }
    const body = {
      title: f.title.trim(),
      slug: f.slug,
      destination: f.destination.trim(),
      description: f.description.trim(),
      // Empty clears the cover.
      coverImageUrl: f.coverImageUrl.trim() || null,
      price: Number(f.price),
      currency: f.currency.toUpperCase(),
      durationDays,
      capacity: Number(f.capacity),
      // A past start date is rejected, so only send it when it changed.
      ...(f.startDate !== initial?.startDate.slice(0, 10) && { startDate: f.startDate }),
      itinerary: days.map((d, i) => ({
        day: i + 1,
        title: d.title.trim(),
        ...(d.description.trim() && { description: d.description.trim() }),
        ...(d.location.trim() && { location: d.location.trim() }),
      })),
    };
    run(
      () =>
        initial
          ? api(`${API.packages}/packages/${initial.id}`, { method: "PATCH", body: JSON.stringify(body) })
          : api(`${API.packages}/packages`, { method: "POST", body: JSON.stringify(body) }),
      "/dashboard/packages",
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5 rounded-[2rem] bg-white/60 p-5 backdrop-blur lg:grid-cols-[0.9fr_1.1fr_1.1fr]">
      {/* Cover preview */}
      <div
        className="flex min-h-80 flex-col justify-between rounded-[1.75rem] p-6 text-white"
        style={{ background: cover(f.destination || "earthcon", f.coverImageUrl) }}
      >
        {initial ? <StatusBadge status={initial.status} /> : <span />}
        <div>
          <p className="flex items-center gap-1 text-white/80">
            <MapPin className="size-4" aria-hidden /> {f.destination || "Destination"}
          </p>
          <p className="mt-1 text-2xl font-medium">{f.title || "Tour name"}</p>
          <p className="mt-3 text-white/90">
            {durationDays} Days / {Math.max(0, durationDays - 1)} Nights
            {f.price && ` · ${money(f.price, /^[A-Z]{3}$/.test(f.currency) ? f.currency : "PKR")}`}
          </p>
          {initial && (
            <p className="mt-1 text-sm text-white/80">
              {initial.bookedSeats} of {initial.capacity} seats booked
            </p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <Field label="Tour Name">
          <input required minLength={2} maxLength={150} value={f.title} onChange={set("title")} className={field} />
        </Field>
        <Field label="URL slug">
          <input
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="Lowercase letters, numbers and dashes"
            value={f.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set("slug")(e);
            }}
            className={field}
          />
        </Field>
        <Field label="Destination">
          <input required value={f.destination} onChange={set("destination")} className={field} />
        </Field>
        <Field label="Cover image URL (optional)">
          <input type="url" pattern="https://.*" title="An https:// image link" placeholder="https://res.cloudinary.com/..." value={f.coverImageUrl} onChange={set("coverImageUrl")} className={field} />
        </Field>
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <Field label="Pricing per Person">
            <input required type="number" min={0} step="0.01" value={f.price} onChange={set("price")} className={field} />
          </Field>
          <Field label="Currency">
            <input required maxLength={3} pattern="[A-Za-z]{3}" value={f.currency} onChange={set("currency")} className={field} />
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Days">
            <input required type="number" min={1} max={365} value={f.durationDays} onChange={set("durationDays")} className={field} />
          </Field>
          <Field label="Seats">
            <input required type="number" min={1} max={1000} value={f.capacity} onChange={set("capacity")} className={field} />
          </Field>
          <Field label="Start date">
            <input required type="date" value={f.startDate} onChange={set("startDate")} className={`${field} px-3`} />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            required
            maxLength={5000}
            rows={5}
            value={f.description}
            onChange={set("description")}
            className={`${field} rounded-xl`}
          />
        </Field>
      </div>

      <div className="flex flex-col">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-lg font-medium">Itinerary</span>
          <button
            type="button"
            disabled={days.length >= durationDays}
            onClick={() => setDays([...days, { title: "", description: "", location: "" }])}
            className="flex items-center gap-1 rounded-full border border-ink/20 px-3 py-1 text-sm hover:bg-white disabled:opacity-40"
          >
            <Plus className="size-4" aria-hidden /> Add day
          </button>
        </div>
        <ol className="flex-1 space-y-3 rounded-3xl border border-ink/15 bg-white/50 p-4">
          {days.length === 0 && <li className="py-8 text-center text-ink/50">No days added yet.</li>}
          {days.map((d, i) => {
            const update = (key: keyof Day) => (e: { target: { value: string } }) =>
              setDays(days.map((x, j) => (j === i ? { ...x, [key]: e.target.value } : x)));
            return (
              <li key={i} className="grid grid-cols-[3.5rem_1fr_auto] gap-2">
                <span className="pt-2 font-medium">Day {i + 1}:</span>
                <div className="space-y-1.5">
                  <input required minLength={2} maxLength={150} placeholder="Title" aria-label={`Day ${i + 1} title`} value={d.title} onChange={update("title")} className="w-full rounded-xl border border-ink/10 px-3 py-1.5" />
                  <textarea rows={2} placeholder="What happens this day" aria-label={`Day ${i + 1} description`} value={d.description} onChange={update("description")} className="w-full rounded-xl border border-ink/10 px-3 py-1.5" />
                  <input placeholder="Location (optional)" aria-label={`Day ${i + 1} location`} value={d.location} onChange={update("location")} className="w-full rounded-xl border border-ink/10 px-3 py-1.5" />
                </div>
                <button
                  type="button"
                  onClick={() => setDays(days.filter((_, j) => j !== i))}
                  aria-label={`Remove day ${i + 1}`}
                  className="h-fit rounded-full p-2 text-ink/60 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ol>

        {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          {initial && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
                className="rounded-full px-5 py-3 text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Delete
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(
                    () =>
                      api(`${API.packages}/packages/${initial.id}/${initial.status === "PUBLISHED" ? "unpublish" : "publish"}`, {
                        method: "POST",
                      }),
                    "/dashboard/packages",
                  )
                }
                className="rounded-full border border-ink px-6 py-3 hover:bg-white disabled:opacity-50"
              >
                {initial.status === "PUBLISHED" ? "Unpublish" : "Publish"}
              </button>
            </>
          )}
          <button type="submit" disabled={busy} className="rounded-full bg-ink px-12 py-3 text-gold-soft hover:bg-black disabled:opacity-50">
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
      {initial && (
        <ConfirmDialog
          open={confirmDelete}
          title={`Delete "${initial.title}"?`}
          confirmLabel="Delete package"
          icon={<Trash2 className="size-6 text-red-600" aria-hidden />}
          onClose={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false);
            run(() => api(`${API.packages}/packages/${initial.id}`, { method: "DELETE" }), "/dashboard/packages");
          }}
        >
          This removes the package for good and cannot be undone. Existing bookings stay in your bookings list.
        </ConfirmDialog>
      )}
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-lg font-medium">{label}</span>
      {children}
    </label>
  );
}
