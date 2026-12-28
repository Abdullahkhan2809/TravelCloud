export function money(amount: string | number, currency = 'PKR') {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

/** Unsplash photo by id, for the landing page imagery (allowed in next.config.ts images.remotePatterns). */
export const photo = (id: string, w = 1600) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;

export function date(value: string) {
  return new Date(value).toLocaleDateString('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Stable earth-toned gradient per destination, shown when a package has no cover photo (and under it while it loads).
const COVERS = [
  ['#3f7f5a', '#1f3d2c'], // forest
  ['#4f8a8b', '#1e3a40'], // glacier teal
  ['#b08a3e', '#4a3a1c'], // ochre
  ['#7d8a55', '#2f3a22'], // olive
  ['#5b6f8a', '#232e3d'], // dusk slate
  ['#a0674a', '#3d2419'], // clay
];
/** CSS background for a package cover: its photo when it has one, over a gradient picked from the seed. */
export function cover(seed: string, imageUrl?: string | null) {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  const [from, to] = COVERS[Math.abs(hash) % COVERS.length];
  const gradient = `linear-gradient(160deg, ${from}, ${to})`;
  return imageUrl ? `center / cover no-repeat url(${JSON.stringify(imageUrl)}), ${gradient}` : gradient;
}
