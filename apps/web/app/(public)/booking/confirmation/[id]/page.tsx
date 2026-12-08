import { Suspense } from "react";
import Confirmation from "@/components/bookings/Confirmation";
import Navbar from "@/components/layout/Navbar";

export default function ConfirmationPage({ params }: PageProps<"/booking/confirmation/[id]">) {
  return (
    <main className="min-h-screen bg-cream pb-20">
      <Navbar />
      <div className="mx-auto max-w-2xl px-5 pt-8 sm:px-8">
        <Suspense>
          <Confirmation params={params} />
        </Suspense>
      </div>
    </main>
  );
}
