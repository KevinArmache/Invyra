import ReloadButton from "@/components/common/ReloadButton";
import ClosedDoor from "@/components/site/ClosedDoor";
import { getTranslations } from "@/lib/i18n/server";

/**
 * Le lien est peut-être bon, mais la base n'a pas répondu (elle se réveille, ou
 * le réseau a coupé) : on propose de réessayer plutôt que d'annoncer un lien
 * invalide.
 */
export default async function Unavailable() {
  const { t } = await getTranslations();
  return (
    <ClosedDoor title={t("common.unavailable_title")} text={t("common.unavailable_desc")}>
      <ReloadButton size="lg" className="max-sm:w-full">
        {t("common.retry")}
      </ReloadButton>
    </ClosedDoor>
  );
}
