import { redirect } from "next/navigation";

// Profile now lives under Settings; keep old links working.
export default function ProfileRedirect() {
  redirect("/dashboard/settings");
}
