import { getEditorPermissions } from "@/app/actions/admin";
import { requireAdmin } from "@/app/actions/auth";
import EditorPermissions from "@/components/admin/team/EditorPermissions";
import AreaTabs from "@/components/shell/AreaTabs";
import { PageHeader } from "@/components/shell/primitives";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.admin.permissions.title") };
}

/**
 * Ce que les éditeurs peuvent faire, réglé par l'administrateur ; le serveur
 * vérifie chaque droit à chaque action.
 */
export default async function PermissionsPage() {
  const { permissions } = await requireAdmin();
  const [allowed, { t }] = await Promise.all([getEditorPermissions(), getTranslations()]);

  return (
    <div className="max-w-5xl">
      <PageHeader
        back={<AreaTabs area="portal.sidebar.team" permissions={permissions} />}
        title={t("portal.admin.permissions.title")}
        subtitle={t("portal.admin.permissions.subtitle")}
      />
      <EditorPermissions allowed={allowed} />
    </div>
  );
}
