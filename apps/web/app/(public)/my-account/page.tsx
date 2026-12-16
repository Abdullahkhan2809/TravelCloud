import Link from "next/link";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { buttonClass } from "@/components/ui/Button";
import { NotAvailable } from "@/components/ui/States";

export const metadata = { title: "My bookings · EarthCon" };

export default function MyAccountPage() {
  return (
    <main className="min-h-screen bg-paper">
      <Navbar />
      <div className="mx-auto max-w-3xl px-5 pt-8 sm:px-8">
        <h1 className="text-5xl font-display tracking-tight">My bookings</h1>
        <p className="mt-2 text-ink/70">You don&apos;t need an account to book. Every booking is confirmed by email.</p>
        <div className="mt-8">
          <NotAvailable title="Traveller accounts are coming">
            <p>Soon you&apos;ll be able to sign in to see your bookings, booking details and profile in one place.</p>
            <p className="mt-2">Until then, your confirmation email has your booking reference. Contact the agency with it for changes or cancellations.</p>
          </NotAvailable>
        </div>
        <Link href="/packages" className={`${buttonClass("primary")} mt-6`}>Find a trip</Link>
      </div>
      <Footer />
    </main>
  );
}
