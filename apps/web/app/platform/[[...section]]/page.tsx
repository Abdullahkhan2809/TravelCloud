import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Building2, CreditCard, Gauge, Layers, Server, Users } from "lucide-react";
import { BrandMark } from "@/components/layout/Navbar";
import { NotAvailable } from "@/components/ui/States";

// Platform operators (EarthCon staff), separate from agency dashboards.
// No platform role or endpoints exist yet, so every section is an honest shell that shows no data.
const SECTIONS = {
  "": { label: "Overview", icon: Gauge, needs: "Platform-wide counts of agencies, bookings and revenue." },
  agencies: { label: "Agencies", icon: Building2, needs: "List, search, suspend and inspect agencies across tenants." },
  users: { label: "Users", icon: Users, needs: "Find users across agencies and reset access." },
  plans: { label: "Plans", icon: Layers, needs: "Create and price SaaS plans." },
  subscriptions: { label: "Subscriptions", icon: CreditCard, needs: "See which agency is on which plan and its payment state." },
  system: { label: "System", icon: Server, needs: "Health of the agency, package, booking and notification services." },
};

export const metadata = { title: "Platform · EarthCon", robots: { index: false } };

export default function PlatformPage({ params }: PageProps<"/platform/[[...section]]">) {
  return (
    <div className="flex min-h-screen bg-ink text-cream">
      <aside className="hidden w-60 shrink-0 p-5 md:block">
        <BrandMark light />
        <p className="mt-1 mb-6 pl-1 text-xs tracking-wider text-cream/50 uppercase">Platform admin</p>
        <nav aria-label="Platform" className="space-y-1">
          {Object.entries(SECTIONS).map(([key, s]) => (
            <Link key={key} href={`/platform${key ? `/${key}` : ""}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-cream/75 hover:bg-white/10 hover:text-cream">
              <s.icon className="size-[18px]" aria-hidden /> {s.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 bg-cream p-6 text-ink sm:p-10 md:rounded-l-[2rem]">
        <Suspense>
          <Section params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Section({ params }: { params: Promise<{ section?: string[] }> }) {
  const { section = [] } = await params;
  const key = section.join("/");
  if (!(key in SECTIONS)) notFound();
  const s = SECTIONS[key as keyof typeof SECTIONS];
  return (
    <>
      <h1 className="mb-6 text-4xl font-medium tracking-tight">{s.label}</h1>
      <NotAvailable title="Integration pending">
        <p>{s.needs}</p>
        <p className="mt-2">This needs a platform-operator role and admin endpoints in the backend. Until they exist this page shows no data and grants no access.</p>
      </NotAvailable>
    </>
  );
}
