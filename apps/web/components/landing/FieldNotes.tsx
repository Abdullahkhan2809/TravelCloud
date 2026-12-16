import { Suspense } from 'react';
import TornEdge from '@/components/ui/TornEdge';
import { listPublished } from '@/lib/api/packages';
import FieldNotesDeck from './FieldNotesDeck';

// "Field notes" band: the published trips as a swipeable photo deck.
export default function FieldNotes() {
  return (
    <section
      aria-labelledby="notes-title"
      className="relative overflow-x-clip bg-night px-5 py-20 text-white sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <h2
          id="notes-title"
          className="mb-10 font-mono text-4xl font-semibold tracking-tight uppercase sm:text-6xl"
        >
          Field notes
        </h2>
        <Suspense fallback={<div className="h-[28rem] animate-pulse rounded-xl bg-white/5" aria-busy="true" />}>
          <Trips />
        </Suspense>
      </div>
      <TornEdge className="text-white" />
    </section>
  );
}

async function Trips() {
  // The trips band above already reports load errors; here a failure just shows the empty note.
  const trips = await listPublished({ limit: 8 }).then((r) => r.items, () => []);
  if (!trips.length)
    return <p className="font-mono text-sm tracking-widest text-white/50 uppercase">Trip photos show here once agencies publish trips.</p>;
  return <FieldNotesDeck trips={trips} />;
}
