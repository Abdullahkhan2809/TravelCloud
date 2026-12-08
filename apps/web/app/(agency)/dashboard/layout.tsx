"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import { useSession } from "@/lib/auth/session";

export default function Layout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const session = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (session === null) router.replace("/login");
  }, [session, router]);

  if (!session) return null;

  return (
    <div className="flex min-h-screen bg-ink">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="min-w-0 flex-1 overflow-x-clip bg-gradient-to-br from-[#f1efe9] via-cream to-[#f1e6c4] p-4 sm:p-7 lg:rounded-l-[2rem]">
        <Topbar session={session} onMenu={() => setMobileOpen(true)} />
        <main className="mx-auto mt-6 max-w-7xl">{children}</main>
      </div>
    </div>
  );
}
