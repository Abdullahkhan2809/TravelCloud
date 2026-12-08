"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Building2, CalendarDays, Check, Mail, ShieldCheck, User } from "lucide-react";
import { initials } from "@/components/layout/Topbar";
import { useApi } from "@/hooks/useApi";
import { api, API } from "@/lib/api/client";
import { saveSession, useSession } from "@/lib/auth/session";
import { date } from "@/lib/utils";
import PageHeader from "@/components/ui/PageHeader";
import { NotAvailable } from "@/components/ui/States";

type Agency = { id: string; name: string; slug: string; contactEmail: string; createdAt: string };

const EDIT_ROLES = ["OWNER", "ADMIN"];

export default function SettingsPage() {
  const session = useSession();
  const { data: agency, error, reload } = useApi<Agency>(`${API.agency}/agencies/current`);

  if (!session) return null;
  const canEdit = EDIT_ROLES.includes(session.role);

  return (
    <>
      <PageHeader title="Settings">Your account and how your agency appears to customers.</PageHeader>

      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        <section className="rounded-[1.75rem] bg-white p-6 text-center">
          <span className="mx-auto grid size-24 place-items-center rounded-full bg-forest text-3xl font-semibold text-gold-soft">
            {initials(session.user.name)}
          </span>
          <h2 className="mt-4 text-2xl font-medium">{session.user.name}</h2>
          <p className="text-ink/60">{session.user.email}</p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-sm font-medium capitalize">
            <ShieldCheck className="size-4" aria-hidden />
            {session.role.toLowerCase()}
          </span>

          <dl className="mt-6 space-y-3 border-t border-ink/10 pt-5 text-left">
            <Info icon={<User className="size-4" aria-hidden />} label="Full name" value={session.user.name} />
            <Info icon={<Mail className="size-4" aria-hidden />} label="Sign-in email" value={session.user.email} />
            <Info icon={<Building2 className="size-4" aria-hidden />} label="Agency ID" value={session.agency.slug} />
            {agency && <Info icon={<CalendarDays className="size-4" aria-hidden />} label="Agency since" value={date(agency.createdAt)} />}
          </dl>
        </section>

        <section className="rounded-[1.75rem] bg-white p-6">
          <h2 className="text-xl font-medium">Agency details</h2>
          <p className="mt-1 text-ink/60">
            {canEdit ? "This is how your agency appears to customers." : "Only owners and admins can change agency details."}
          </p>

          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
          {!agency && !error && <p className="mt-4 text-ink/60">Loading…</p>}
          {agency && <AgencyForm agency={agency} canEdit={canEdit} onSaved={reload} />}
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <NotAvailable title="Branding">
          Logo and brand colour for your public pages need file upload support in the agency service.
        </NotAvailable>
        <NotAvailable title="Change name or password">
          The agency service has no endpoint to update your own name or password yet.
        </NotAvailable>
      </div>
    </>
  );
}

function AgencyForm({ agency, canEdit, onSaved }: { agency: Agency; canEdit: boolean; onSaved: () => void }) {
  const session = useSession();
  const [name, setName] = useState(agency.name);
  const [contactEmail, setContactEmail] = useState(agency.contactEmail);
  const [status, setStatus] = useState<{ kind: "error" | "saved"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = name.trim() !== agency.name || contactEmail.trim() !== agency.contactEmail;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const updated = await api<Agency>(`${API.agency}/agencies/current`, {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim(), contactEmail: contactEmail.trim() }),
      });
      // Keep the top bar's agency name in sync without signing in again.
      if (session) saveSession({ ...session, agency: { ...session.agency, name: updated.name } });
      setStatus({ kind: "saved", text: "Agency details saved." });
      onSaved();
    } catch (err) {
      setStatus({ kind: "error", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const field =
    "w-full rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none focus:border-gold focus:ring-2 focus:ring-gold/30 disabled:bg-cream disabled:text-ink/60";

  return (
    <form onSubmit={onSubmit} className="mt-6 max-w-xl space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Agency name</span>
        <input required minLength={2} maxLength={100} disabled={!canEdit} value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Contact email</span>
        <input required type="email" disabled={!canEdit} value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className={field} />
        <span className="mt-1 block text-xs text-ink/70">Where customers and EarthCon reach your agency.</span>
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Agency ID</span>
        <input disabled value={agency.slug} className={field} />
        <span className="mt-1 block text-xs text-ink/70">Used to sign in. It can&apos;t be changed.</span>
      </label>

      {status && (
        <p
          role={status.kind === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-xl p-3 text-sm ${status.kind === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}
        >
          {status.kind === "saved" && <Check className="size-4" aria-hidden />}
          {status.text}
        </p>
      )}

      {canEdit && (
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={!dirty || busy}
            onClick={() => {
              setName(agency.name);
              setContactEmail(agency.contactEmail);
              setStatus(null);
            }}
            className="rounded-xl px-5 py-3 hover:bg-cream disabled:opacity-40"
          >
            Discard
          </button>
          <button type="submit" disabled={!dirty || busy} className="rounded-xl bg-ink px-8 py-3 text-gold-soft hover:bg-black disabled:opacity-40">
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      )}
    </form>
  );
}

function Info({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-cream text-forest">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-ink/60">{label}</dt>
        <dd className="truncate">{value}</dd>
      </div>
    </div>
  );
}
