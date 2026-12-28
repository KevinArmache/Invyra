import { getEditorPermissions } from "@/app/actions/admin";
import { getTranslations } from "@/lib/i18n/server";
import { PageHeader } from "@/components/shell/primitives";
import PermissionsMatrix from "@/components/admin/PermissionsMatrix";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.admin.permissions.title") };
}

/**
 * Tous les droits de chaque rôle, réunis au même endroit. L'administrateur y
 * règle ceux des éditeurs ; le serveur les vérifie à chaque action.
 */
export default async function AdminPermissionsPage() {
  const [permissions, { t }] = await Promise.all([
    getEditorPermissions(),
    getTranslations(),
  ]);

  return (
    <>
      <PageHeader
        title={t("portal.admin.permissions.title")}
        subtitle={t("portal.admin.permissions.subtitle")}
      />
      <PermissionsMatrix permissions={permissions} />
    </>
  );
}
