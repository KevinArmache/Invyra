import { redirect } from "next/navigation";

import { requireAuth } from "@/app/actions/auth";
import { navigationFor } from "@/components/shell/navigation";

/** L'administration s'ouvre sur la première page permise à la personne. */
export default async function AdminPage() {
  const { permissions } = await requireAuth();
  const area = navigationFor(permissions).find(({ key }) => key === "admin");
  redirect(area?.items[0].pages[0].href ?? "/dashboard");
}
