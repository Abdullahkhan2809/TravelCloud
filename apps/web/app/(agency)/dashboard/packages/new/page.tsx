import PackageForm from "@/components/packages/PackageForm";
import PageHeader from "@/components/ui/PageHeader";

export default function NewPackagePage() {
  return (
    <>
      <PageHeader title="New package" crumbs={[{ href: "/dashboard/packages", label: "Packages" }]}>
        It starts as a draft. Publish it when the details are final.
      </PageHeader>
      <PackageForm />
    </>
  );
}
