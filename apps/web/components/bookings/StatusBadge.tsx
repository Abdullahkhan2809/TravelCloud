const STYLES: Record<string, string> = {
  PUBLISHED: "bg-emerald-100 text-emerald-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  PENDING: "bg-gold-soft text-ink",
  DRAFT: "bg-gold-soft text-ink",
  CANCELLED: "bg-red-100 text-red-700",
  ARCHIVED: "bg-ink/10 text-ink/70",
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block w-fit rounded-full px-4 py-1.5 text-sm font-medium capitalize ${STYLES[status] ?? ""}`}>
      {status.toLowerCase()}
    </span>
  );
}
