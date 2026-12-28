import { getAllUsers } from "@/app/actions/admin";
import { getCurrentUser } from "@/app/actions/auth";
import { getTranslations } from "@/lib/i18n/server";
import { PageHeader } from "@/components/shell/primitives";
import { NewAccessButton } from "@/components/admin/AccessDialog";
import UsersTable from "@/components/admin/UsersTable";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.admin.users") };
}

/**
 * L'équipe : l'administrateur y crée les accès des éditeurs, les renouvelle
 * et les suspend. Personne ne s'inscrit depuis le site.
 */
export default async function AdminUsersPage() {
  const [users, currentUser, { t }] = await Promise.all([
    getAllUsers(),
    getCurrentUser(),
    getTranslations(),
  ]);

  return (
    <>
      <PageHeader
        title={t("portal.admin.users")}
        subtitle={t("portal.admin.users_subtitle")}
        action={<NewAccessButton />}
      />

      {/* `currentUserId` permet à la table de griser les actions qu'un admin
          ne peut pas exercer sur son propre compte, au lieu de laisser le
          serveur refuser après coup. */}
      <UsersTable users={users} currentUserId={currentUser.id} />
    </>
  );
}
