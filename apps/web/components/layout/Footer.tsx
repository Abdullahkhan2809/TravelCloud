import Link from "next/link";
import { BrandMark } from "@/components/layout/Navbar";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "Travellers", links: [["/packages", "Trips"], ["/#how", "How it works"], ["/my-account", "My bookings"], ["/#faq", "FAQ"]] },
  { title: "Agencies", links: [["/register", "Create account"], ["/login", "Sign in"]] },
];

export default function Footer() {
  return (
    <footer className="mt-20 rounded-t-[2.5rem] bg-ink text-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <BrandMark light />
          <p className="mt-4 max-w-xs text-cream/70">Guided trips from trusted travel agencies, booked in a few clicks.</p>
        </div>
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <h3 className="font-semibold text-gold-soft">{c.title}</h3>
            <ul className="mt-3 space-y-2 text-cream/70">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-cream">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="border-t border-cream/10 py-6 text-center text-sm text-cream/60">© 2026 EarthCon. All rights reserved.</p>
    </footer>
  );
}
