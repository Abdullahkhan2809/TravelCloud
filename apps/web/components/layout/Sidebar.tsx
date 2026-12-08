"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, ChevronsLeft, CreditCard, Home, Plane, Settings, UserRound, Users, X } from "lucide-react";

const GROUPS = [
  {
    label: "Operate",
    items: [
      { href: "/dashboard", label: "Overview", icon: Home },
      { href: "/dashboard/bookings", label: "Bookings", icon: CalendarDays },
      { href: "/dashboard/packages", label: "Packages", icon: Plane },
      { href: "/dashboard/customers", label: "Customers", icon: UserRound },
      { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    label: "Agency",
    items: [
      { href: "/dashboard/team", label: "Team", icon: Users },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
      { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
    ],
  },
];

export default function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onClose,
}: {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-30 bg-ink/60 lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-ink text-cream transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        <div className="flex h-20 items-center justify-between gap-2 px-5">
          <Link href="/dashboard" className="flex items-center gap-2" onClick={onClose}>
            <Image src="/earthcon-logo.png" alt="" width={44} height={44} className="scale-150" preload />
            <span className={`text-xl font-semibold tracking-tight ${collapsed ? "lg:sr-only" : ""}`}>EarthCon</span>
          </Link>
          <button type="button" onClick={onClose} aria-label="Close menu" className="grid size-10 place-items-center rounded-lg hover:bg-white/10 lg:hidden">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <nav aria-label="Dashboard" className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
          {GROUPS.map((g) => (
            <div key={g.label}>
              <p className={`mb-2 px-3 text-xs font-medium tracking-wider text-cream/40 uppercase ${collapsed ? "lg:sr-only" : ""}`}>{g.label}</p>
              <ul className="space-y-1">
                {g.items.map(({ href, label, icon: Icon }) => {
                  const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={onClose}
                        title={collapsed ? label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                          active ? "bg-gold-soft font-medium text-ink" : "text-cream/75 hover:bg-white/10 hover:text-cream"
                        } ${collapsed ? "lg:justify-center" : ""}`}
                      >
                        <Icon className="size-[18px] shrink-0" aria-hidden />
                        <span className={collapsed ? "lg:sr-only" : ""}>{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="m-3 hidden items-center gap-3 rounded-xl px-3 py-2.5 text-cream/60 hover:bg-white/10 hover:text-cream lg:flex"
        >
          <ChevronsLeft className={`size-[18px] shrink-0 transition ${collapsed ? "rotate-180" : ""}`} aria-hidden />
          <span className={collapsed ? "sr-only" : "text-sm"}>Collapse</span>
        </button>
      </aside>
    </>
  );
}
