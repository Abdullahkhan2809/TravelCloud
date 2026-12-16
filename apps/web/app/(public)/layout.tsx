import { Suspense, type ReactNode } from "react";
import CurtainTransition from "@/components/layout/CurtainTransition";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Suspense>
        <CurtainTransition />
      </Suspense>
    </>
  );
}
