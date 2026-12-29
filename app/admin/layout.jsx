import { redirect } from "next/navigation";

import { getCurrentUser, logout, requireAuth } from "@/app/actions/auth";
import Texts from "@/components/common/Texts";
import DashboardShell from "@/components/shell/DashboardShell";
import { ADMIN_AREA } from "@/lib/auth/permissions";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return {
    title: { default: t("portal.sidebar.admin"), template: "%s · Invyra" },
    robots: { index: false, follow: false },
  };
}

export default async function AdminLayout({ children }) {
  // Le filtre d'entrée ne regarde que la présence d'un cookie : les droits se
  // lisent en base ici, puis chaque page vérifie le sien. Un éditeur n'entre
  // que si l'administrateur lui a confié une de ces pages.
  const { permissions } = await requireAuth();
  if (!ADMIN_AREA.some((permission) => permissions[permission])) redirect("/dashboard");
  const user = await getCurrentUser();

  // Même cadre et même menu que l'espace principal.
  return (
    <Texts names={["portal", "stationery"]}>
      <DashboardShell user={user} permissions={permissions} logoutAction={logout}>
        {children}
      </DashboardShell>
    </Texts>
  );
}
