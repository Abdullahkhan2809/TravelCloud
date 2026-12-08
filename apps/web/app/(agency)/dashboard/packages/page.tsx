"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import PackageCard from "@/components/packages/PackageCard";
import { buttonClass } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/Input";
import PageHeader from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useApi } from "@/hooks/useApi";
import { API, type Page } from "@/lib/api/client";
import type { PackageStatus, TravelPackage } from "@/types/package";

const TABS: { label: string; value: "" | PackageStatus }[] = [
  { label: "All", value: "" },
  { label: "Published", value: "PUBLISHED" },
  { label: "Drafts", value: "DRAFT" },
];

export default function PackagesPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"" | PackageStatus>("");
  // shortcut: filters run on the latest 100 packages in the browser, add query params to /packages/mine past that
  const { data, error, reload } = useApi<Page<TravelPackage>>(`${API.packages}/packages/mine?limit=100`);
  const items = data?.items ?? [];
  const q = query.trim().toLowerCase();
  const shown = items.filter(
    (p) => (!status || p.status === status) && (!q || `${p.title} ${p.destination}`.toLowerCase().includes(q)),
  );
  const count = (s: "" | PackageStatus) => (s ? items.filter((p) => p.status === s).length : items.length);

  return (
    <>
      <PageHeader
        title="Packages"
        action={
          <Link href="/dashboard/packages/new" className={buttonClass("primary")}>
            <Plus className="size-4" aria-hidden /> New package
          </Link>
        }
      >
        Create trips, publish them to the public site and track seats.
      </PageHeader>

      <section className="rounded-2xl bg-white p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Package status" className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-cream p-1">
            {TABS.map((t) => (
              <button
                key={t.label}
                role="tab"
                aria-selected={status === t.value}
                onClick={() => setStatus(t.value)}
                className={`rounded-lg px-4 py-1.5 text-sm ${status === t.value ? "bg-ink text-gold-soft" : "hover:bg-white"}`}
              >
                {t.label} <span className="tabular-nums opacity-60">{data ? count(t.value) : ""}</span>
              </button>
            ))}
          </div>
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search packages</span>
            <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink/50" aria-hidden />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title or destination" className={`${inputClass} py-2 pl-10`} />
          </label>
        </div>

        {error && <ErrorState onRetry={reload}>{error}</ErrorState>}
        {!data && !error && (
          <div role="status" aria-label="Loading packages" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[4/4.3] rounded-[1.75rem]" />)}
          </div>
        )}
        {data && shown.length === 0 && (
          <EmptyState
            title={items.length ? "No packages match" : "No packages yet"}
            action={!items.length && <Link href="/dashboard/packages/new" className={buttonClass("primary", "sm")}>Create your first package</Link>}
          >
            {items.length ? "Try another search or status." : "Packages you create start as drafts. Publish them when they're ready."}
          </EmptyState>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((p) => <PackageCard key={p.id} pkg={p} />)}
        </div>
      </section>
    </>
  );
}
