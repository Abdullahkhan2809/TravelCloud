"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Topbar from "@/components/layout/Topbar";
import { useSession } from "@/lib/auth/session";

// Dark frame around one rounded cream panel; navigation lives in the top bar.
export default function Layout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const session = useSession();

  useEffect(() => {
    if (session === null) router.replace("/login");
  }, [session, router]);

  if (!session) return null;

  return (
    <div className="min-h-screen bg-ink p-2 sm:p-3">
      <div className="min-h-[calc(100vh-1rem)] overflow-x-clip  bg-gradient-to-br from-[#f1efe9] via-cream to-[#f1e6c4] p-4 sm:min-h-[calc(100vh-1.5rem)] sm:rounded-[2rem] sm:p-7">
        <Topbar session={session} />
        <main className="mx-auto mt-6 max-w-7xl">{children}</main>
      </div>
    </div>
  );
}
