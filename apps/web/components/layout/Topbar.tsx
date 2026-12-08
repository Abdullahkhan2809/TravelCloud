"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { LogOut, Menu } from "lucide-react";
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

export default function Topbar({ session, onMenu }: { session: Session; onMenu: () => void }) {
  const pathname = usePathname();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <header className="flex items-center justify-between gap-4">
      <button type="button" onClick={onMenu} aria-label="Open menu" className="grid size-11 place-items-center rounded-xl border border-ink/15 bg-white lg:hidden">
        <Menu className="size-5" aria-hidden />
      </button>
      <p className="hidden text-sm text-ink/60 lg:block">{session.agency.name}</p>

      <div className="flex items-center gap-2">
        <Link
          href="/dashboard/settings"
          aria-current={pathname === "/dashboard/settings" ? "page" : undefined}
          className="flex items-center gap-2 rounded-full py-1 pl-3 pr-1 hover:bg-white/70"
        >
          <span className="hidden text-right text-sm leading-tight sm:block">
            <span className="block font-semibold">{session.user.name}</span>
            <span className="block text-ink/60 capitalize">{session.role.toLowerCase()}</span>
          </span>
          <span className="grid size-10 place-items-center rounded-full bg-forest text-sm font-semibold text-gold-soft">
            {initials(session.user.name)}
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="grid size-10 place-items-center rounded-full border border-ink/15 hover:bg-white"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="size-[18px]" aria-hidden />
        </button>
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
