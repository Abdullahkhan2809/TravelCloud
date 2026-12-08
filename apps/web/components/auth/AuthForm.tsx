"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import { api, API } from "@/lib/api/client";
import { saveSession, type Session } from "@/lib/auth/session";

const HIGHLIGHTS = [
  {
    title: "Packages that sell themselves",
    body: "Publish tours with day-by-day itineraries, travel dates and live seat counts your customers can trust.",
  },
  {
    title: "No more overbooking",
    body: "Every seat is reserved the moment a customer books, so two travellers never get the same place.",
  },
  {
    title: "Customers always in the loop",
    body: "Booking received, confirmed or cancelled: EarthCon emails your customers automatically.",
  },
];

const input =
  "w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-[15px] outline-none placeholder:text-ink/40 focus:border-gold focus:ring-2 focus:ring-gold/30";

const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [agencyName, setAgencyName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const isLogin = mode === "login";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)));
      saveSession(await api<Session>(`${API.agency}/auth/${mode}`, { method: "POST", body }));
      router.replace("/dashboard");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto grid min-h-[calc(107vh-3rem)]   rounded-b-[12px] bg-white p-3 lg:grid-cols-2">
        <BrandPanel />

        <section className="flex flex-col items-center justify-center px-4 py-10">
          <div className="w-full max-w-sm">
            <Image src="/earthcon-logo.png" alt="EarthCon" width={56} height={56} className="mx-auto mb-4 scale-150 lg:hidden" preload />

            <nav aria-label="Account" className="mx-auto mb-6 flex w-fit gap-1 rounded-xl bg-cream p-1 text-sm">
              <Tab href="/login" active={isLogin} icon={<LogIn className="size-4" aria-hidden />}>Login</Tab>
              <Tab href="/register" active={!isLogin} icon={<UserPlus className="size-4" aria-hidden />}>Sign Up</Tab>
            </nav>

            <h1 className="text-center text-3xl font-semibold">{isLogin ? "Welcome back" : "Create your agency"}</h1>
            <p className="mt-1.5 text-center text-ink/60">
              {isLogin ? "Sign in to manage your packages and bookings." : "Set up your agency on EarthCon in a minute."}
            </p>

            {/* method=post keeps credentials out of the URL if JS has not loaded yet */}
            <form method="post" onSubmit={onSubmit} className="mt-8 space-y-4">
              {!isLogin && (
                <>
                  <Field label="Agency name">
                    <input
                      name="agencyName"
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="e.g. Northern Trails Travel"
                      value={agencyName}
                      onChange={(e) => {
                        setAgencyName(e.target.value);
                        if (!slugEdited) setSlug(toSlug(e.target.value));
                      }}
                      className={input}
                    />
                  </Field>
                  <Field label="Your name">
                    <input name="ownerName" required minLength={2} maxLength={100} autoComplete="name" placeholder="Enter your full name" className={input} />
                  </Field>
                </>
              )}

              <Field
                label="Agency ID"
                hint={
                  isLogin
                    ? "The short ID you chose when registering, e.g. northern-trails."
                    : "Used to sign in. Lowercase letters, numbers and dashes."
                }
              >
                <input
                  name="agencySlug"
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  title="Lowercase letters, numbers and dashes, e.g. northern-trails"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="northern-trails"
                  {...(!isLogin && {
                    value: slug,
                    onChange: (e: { target: { value: string } }) => {
                      setSlugEdited(true);
                      setSlug(e.target.value.toLowerCase());
                    },
                  })}
                  className={input}
                />
              </Field>

              <Field label="Email address">
                <input name="email" type="email" required autoComplete="email" placeholder="Enter your email address" className={input} />
              </Field>

              <Field label="Password" hint={isLogin ? undefined : "At least 8 characters."}>
                <div className="relative">
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    placeholder="Enter your password"
                    className={`${input} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 grid w-12 place-items-center text-ink/50 hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
                  </button>
                </div>
              </Field>

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-gradient-to-b from-[#3a3a3a] to-ink py-3.5 font-medium text-gold-soft shadow-sm hover:to-black disabled:opacity-60"
              >
                {busy ? "Please wait…" : isLogin ? "Sign in" : "Create agency"}
              </button>
            </form>

            <p className="mt-8 text-center text-sm text-ink/70">
              {isLogin ? "New to EarthCon? " : "Already have an account? "}
              <Link href={isLogin ? "/register" : "/login"} className="font-medium text-forest underline underline-offset-2">
                {isLogin ? "Create an agency" : "Sign in"}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function BrandPanel() {
  const [i, setI] = useState(0);
  const item = HIGHLIGHTS[i];
  const go = (d: number) => setI((i + d + HIGHLIGHTS.length) % HIGHLIGHTS.length);

  return (
    <aside className="relative hidden overflow-hidden rounded-[12px] bg-gradient-to-br from-forest via-[#174a2e] to-[#0f2f1d] p-8 text-white lg:flex lg:flex-col">
      {/* Oversized logo as a watermark, echoing the cube mark */}
      <Image src="/earthcon-logo.png" alt="" width={620} height={620} aria-hidden className="pointer-events-none absolute -right-40 top-10 opacity-15" />
      <div className="absolute -left-24 -top-24 size-72 rounded-full bg-gold/20 blur-3xl" aria-hidden />

      <div className="relative flex items-center gap-3">
        <span className="grid size-14 place-items-center rounded-xl bg-cream">
          <Image src="/earthcon-logo.png" alt="" width={44} height={44} className="scale-150" preload />
        </span>
        <span className="text-2xl font-semibold tracking-tight">EarthCon</span>
      </div>

      <p className="relative mt-auto max-w-md text-4xl font-medium leading-tight">
        Run your travel agency <span className="text-gold-soft">from one place.</span>
      </p>

      <section
        aria-roledescription="carousel"
        aria-label="Why agencies use EarthCon"
        className="relative mt-10 rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur-md"
      >
        <div aria-live="polite">
          <p className="text-xl font-medium">{item.title}</p>
          <p className="mt-2 text-white/80">{item.body}</p>
        </div>
        <div className="mt-6 flex items-center justify-between">
          <div className="flex gap-1.5" aria-hidden>
            {HIGHLIGHTS.map((_, j) => (
              <span key={j} className={`h-1.5 rounded-full transition-all ${j === i ? "w-6 bg-gold" : "w-1.5 bg-white/40"}`} />
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => go(-1)} aria-label="Previous" className="grid size-10 place-items-center rounded-full hover:bg-white/15">
              <ArrowLeft className="size-5" aria-hidden />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next" className="grid size-10 place-items-center rounded-full hover:bg-white/15">
              <ArrowRight className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      </section>
    </aside>
  );
}

function Tab({ href, active, icon, children }: { href: string; active: boolean; icon: ReactNode; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 ${active ? "bg-white font-medium shadow-sm" : "text-ink/60 hover:text-ink"}`}
    >
      {icon}
      {children}
    </Link>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink/70">{hint}</span>}
    </label>
  );
}
