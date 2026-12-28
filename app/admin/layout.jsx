import { redirect } from "next/navigation";

import { getCurrentUser, logout, requireAuth } from "@/app/actions/auth";
import DashboardShell from "@/components/shell/DashboardShell";
import { ADMIN_AREA } from "@/lib/auth/permissions";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return {
    title: { default: t("portal.sidebar.admin"), template: "%s · Admin" },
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

  // Même coquille que l'espace principal, avec le menu d'administration. Le
  // menu est désigné par son nom : ses icônes sont des fonctions, qu'un
  // composant serveur ne peut pas transmettre à DashboardShell (client).
  return (
    <DashboardShell
      user={user}
      permissions={permissions}
      section="admin"
      homeHref={permissions["team.manage"] ? "/admin" : "/dashboard"}
      logoutAction={logout}
    >
      {children}
    </DashboardShell>
  );
}
