"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, CreditCard, Home, LogOut, Plane, Settings, UserRound, Users } from "lucide-react";
import ConfirmDialog from "@/components/ui/Modal";
import { clearSession, type Session } from "@/lib/auth/session";

export function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// Daily work sits in the pill bar; agency admin pages are the round icon buttons on the right.
const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/dashboard/bookings", label: "Bookings", icon: CalendarDays },
  { href: "/dashboard/packages", label: "Packages", icon: Plane },
  { href: "/dashboard/customers", label: "Customers", icon: UserRound },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
];
const ADMIN = [
  { href: "/dashboard/team", label: "Team", icon: Users },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

const iconButton = "grid size-10 shrink-0 place-items-center rounded-full border border-ink/10 bg-white transition hover:bg-gold-soft";

export default function Topbar({ session }: { session: Session }) {
  const pathname = usePathname();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  return (
    <header className="flex flex-wrap items-center gap-3 lg:flex-nowrap">
      <Link href="/dashboard" className="flex items-center gap-2">
        <Image src="/earthcon-logo.png" alt="" width={40} height={40} className="scale-150" preload />
        <span className="text-xl font-semibold tracking-tight">EarthCon</span>
      </Link>

      {/* Second row on small screens, scrolling sideways; centred in the bar from lg up. */}
      <nav aria-label="Dashboard" className="order-last w-full overflow-x-auto lg:order-none lg:mx-auto lg:w-auto">
        <ul className="flex w-max gap-1 rounded-full bg-white p-1 shadow-sm">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm whitespace-nowrap transition ${
                    active ? "bg-ink font-medium text-gold-soft" : "text-ink/70 hover:bg-cream hover:text-ink"
                  }`}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="ml-auto flex items-center gap-2 lg:ml-0">
        {ADMIN.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-label={label}
            title={label}
            aria-current={isActive(href) ? "page" : undefined}
            className={`${iconButton} ${isActive(href) ? "border-ink bg-ink text-gold-soft hover:bg-ink" : ""}`}
          >
            <Icon className="size-[18px]" aria-hidden />
          </Link>
        ))}
        <button type="button" onClick={() => setConfirmOpen(true)} className={iconButton} aria-label="Sign out" title="Sign out">
          <LogOut className="size-[18px]" aria-hidden />
        </button>
        <span
          role="img"
          aria-label={`Signed in as ${session.user.name}, ${session.role.toLowerCase()} at ${session.agency.name}`}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-forest text-sm font-semibold text-gold-soft"
          title={`${session.user.name} · ${session.role.toLowerCase()} · ${session.agency.name}`}
        >
          {initials(session.user.name)}
        </span>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Sign out of EarthCon?"
        confirmLabel="Sign out"
        icon={<LogOut className="size-6 text-ink" aria-hidden />}
        onClose={() => setConfirmOpen(false)}
        // The dashboard layout sends signed-out users to /login.
        onConfirm={clearSession}
      >
        You will need your agency ID, email and password to sign in again.
      </ConfirmDialog>
    </header>
  );
}
