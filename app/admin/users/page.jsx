import { getAllUsers } from "@/app/actions/admin";
import { requireAdmin } from "@/app/actions/auth";
import NewAccessButton from "@/components/admin/team/NewAccessButton";
import TeamList from "@/components/admin/team/TeamList";
import AreaTabs from "@/components/shell/AreaTabs";
import { PageHeader } from "@/components/shell/primitives";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.admin.users") };
}

/**
 * L'équipe : l'administrateur y crée les accès des éditeurs, les renouvelle
 * et les suspend. Personne ne s'inscrit depuis le site.
 */
export default async function TeamPage() {
  const { userId, permissions } = await requireAdmin();
  const [users, { t }] = await Promise.all([getAllUsers(), getTranslations()]);

  return (
    <>
      <PageHeader
        back={<AreaTabs area="portal.sidebar.team" permissions={permissions} />}
        title={t("portal.admin.users")}
        subtitle={t("portal.admin.users_subtitle")}
        action={<NewAccessButton />}
      />
      <TeamList users={users} currentUserId={userId} />
    </>
  );
}
