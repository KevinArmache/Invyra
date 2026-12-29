import { redirect } from "next/navigation";

import { getCurrentUser, logout } from "@/app/actions/auth";
import Texts from "@/components/common/Texts";
import DashboardShell from "@/components/shell/DashboardShell";
import { getPermissions } from "@/lib/auth/session";

// Chaque écran dépend de la session et de la langue, toutes deux dans des
// cookies. Le dire explicitement évite à la compilation de tenter un
// pré-rendu statique qui échoue de toute façon, et rend le journal lisible.
export const dynamic = "force-dynamic";

// Espace personnel : rien à indexer.
export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }) {
  // Le filtre d'entrée n'a vu qu'un cookie ; la session est vérifiée en base
  // ici, à l'arrivée, puis par chaque page (requireAuth) : un layout n'est
  // pas rejoué d'une page à l'autre, et un compte peut être suspendu
  // entre-temps.
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <Texts names={["portal", "dashboard", "settings", "stationery", "public_template"]}>
      <DashboardShell
        user={user}
        permissions={await getPermissions()}
        logoutAction={logout}
      >
        {children}
      </DashboardShell>
    </Texts>
  );
}
