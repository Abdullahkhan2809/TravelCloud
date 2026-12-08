"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ExternalLink } from "lucide-react";
import PackageForm from "@/components/packages/PackageForm";
import { buttonClass } from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import { ErrorState, Loading } from "@/components/ui/States";
import { useApi } from "@/hooks/useApi";
import { API } from "@/lib/api/client";
import type { TravelPackage } from "@/types/package";

export default function EditPackagePage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<TravelPackage>(`${API.packages}/packages/${id}`);

  return (
    <>
      <PageHeader
        title={data?.title ?? "Edit package"}
        crumbs={[{ href: "/dashboard/packages", label: "Packages" }]}
        action={
          data?.status === "PUBLISHED" && (
            <Link href={`/packages/${data.id}`} target="_blank" className={buttonClass("outline", "sm")}>
              View on site <ExternalLink className="size-4" aria-hidden />
            </Link>
          )
        }
      />
      {error && <ErrorState onRetry={reload}>{error}</ErrorState>}
      {!data && !error && <Loading />}
      {data && <PackageForm initial={data} />}
    </>
  );
}
