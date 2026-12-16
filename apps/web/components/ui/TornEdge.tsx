// Ragged paper edge between sections. Fill comes from the text colour
// (e.g. text-white); `top` flips it to sit on a section's upper edge.
const PATH = (() => {
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  let d = "M0 40 L0 22";
  for (let x = 0; x < 1200; x += 10 + rnd() * 22) d += ` L${x.toFixed(0)} ${(8 + rnd() * 20).toFixed(1)}`;
  return `${d} L1200 18 L1200 40 Z`;
})();

export default function TornEdge({ className = "text-white", top = false }: { className?: string; top?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1200 40"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute left-0 z-10 h-5 w-full sm:h-9 ${top ? "top-0 -translate-y-[calc(100%-1px)] rotate-180" : "bottom-0 translate-y-px"} ${className}`}
    >
      <path d={PATH} fill="currentColor" />
    </svg>
  );
}
