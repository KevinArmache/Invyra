import { getCheckInState } from "@/app/actions/checkin";
import CheckInStation from "@/components/checkin/CheckInStation";
import Texts from "@/components/common/Texts";
import ClosedDoor from "@/components/site/ClosedDoor";
import Unavailable from "@/components/site/Unavailable";
import { getTranslations } from "@/lib/i18n/server";
import { linkReader, privateMetadata } from "@/lib/invitation/private-link";

/**
 * Accueil des invités le jour J, ouvert par l'équipe d'accueil avec le lien
 * secret que l'hôte lui a confié (voir app/actions/checkin.js). Pas de
 * compte : le jeton du lien suffit, et l'hôte peut le régénérer.
 */

const readState = linkReader("check-in", getCheckInState);

export async function generateMetadata({ params }) {
  const { token } = await params;
  const [{ found }, { t }] = await Promise.all([readState(token), getTranslations()]);
  const kind = t("checkin.meta_title");
  if (!found) return privateMetadata(null, { title: kind });

  return privateMetadata(found.event, {
    title: `${kind} · ${found.event.title}`,
    description: t("checkin.start_desc"),
  });
}

export default async function CheckInPage({ params }) {
  const { token } = await params;
  const { found, failed } = await readState(token);

  if (failed) return <Unavailable />;
  if (!found) {
    const { t } = await getTranslations();
    return <ClosedDoor title={t("checkin.invalid_title")} text={t("checkin.invalid_desc")} />;
  }

  return (
    <Texts names={["checkin"]}>
      <CheckInStation token={token} initialState={found} />
    </Texts>
  );
}
