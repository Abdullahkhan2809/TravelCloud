import { Suspense } from "react";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default function Page({ params }: PageProps) {
  return (
    <Suspense fallback={<main>Loading...</main>}>
      <PageContent params={params} />
    </Suspense>
  );
}

async function PageContent({ params }: PageProps) {
  const { id } = await params;

  return (
    <main>
      <h1>Customer Booking Details</h1>
      <p>id: {id}</p>
    </main>
  );
}