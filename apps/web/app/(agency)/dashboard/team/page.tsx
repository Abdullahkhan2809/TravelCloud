"use client";

import { UserPlus } from "lucide-react";
import { initials } from "@/components/layout/Topbar";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import { NotAvailable } from "@/components/ui/States";
import { useSession } from "@/lib/auth/session";

const ROLES = [
  { role: "OWNER", text: "Everything, including agency settings and billing." },
  { role: "ADMIN", text: "Manage packages, bookings and agency details." },
  { role: "MEMBER", text: "Work with packages and bookings. Cannot change agency settings." },
];

export default function TeamPage() {
  const session = useSession();
  if (!session) return null;
  const canInvite = session.role === "OWNER" || session.role === "ADMIN";

  return (
    <>
      <PageHeader
        title="Team"
        action={
          <Button disabled title="Invitations are not available yet">
            <UserPlus className="size-4" aria-hidden /> Invite member
          </Button>
        }
      >
        People who can sign in to {session.agency.name}.
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <section className="rounded-2xl bg-white p-5">
          <h2 className="mb-4 text-xl font-medium">Members</h2>
          <ul className="divide-y divide-ink/10">
            <li className="flex items-center justify-between gap-3 py-3">
              <span className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-forest text-sm font-semibold text-gold-soft">{initials(session.user.name)}</span>
                <span>
                  <span className="block font-medium">{session.user.name} <span className="text-sm font-normal text-ink/60">(you)</span></span>
                  <span className="block text-sm text-ink/60">{session.user.email}</span>
                </span>
              </span>
              <span className="rounded-full bg-gold-soft px-3 py-1 text-sm font-medium capitalize">{session.role.toLowerCase()}</span>
            </li>
          </ul>
          <div className="mt-4">
            <NotAvailable title="Member list and invitations">
              The agency service stores memberships but has no endpoint to list or invite members yet, so only you are shown.
              {!canInvite && " Only owners and admins will be able to invite."}
            </NotAvailable>
          </div>
        </section>

        <section className="h-fit rounded-2xl bg-white p-5">
          <h2 className="text-xl font-medium">Roles</h2>
          <dl className="mt-4 space-y-4">
            {ROLES.map((r) => (
              <div key={r.role}>
                <dt className="font-medium capitalize">{r.role.toLowerCase()}</dt>
                <dd className="text-sm text-ink/70">{r.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
