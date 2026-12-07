import { Suspense } from "react";

type PageProps = {
  params: Promise<{
    packageId: string;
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
  const { packageId } = await params;

  return (
    <main>
      <h1>Book Package</h1>
      <p>packageId: {packageId}</p>
    </main>
  );
}