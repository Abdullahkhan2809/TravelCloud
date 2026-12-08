import PageHeader from "@/components/ui/PageHeader";
import { NotAvailable } from "@/components/ui/States";

export default function BillingPage() {
  return (
    <>
      <PageHeader title="Billing">Your EarthCon plan and invoices.</PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <NotAvailable title="Plans and subscriptions">
          EarthCon is free while in early access. Plans, subscription status and payment methods will appear here once billing launches.
        </NotAvailable>
        <NotAvailable title="Invoices">
          No invoices yet. You haven&apos;t been charged for anything.
        </NotAvailable>
      </div>
    </>
  );
}
