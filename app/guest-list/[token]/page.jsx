import Texts from "@/components/common/Texts";
import SharedGuestList from "@/components/guests/SharedGuestList";
import ClosedDoor from "@/components/site/ClosedDoor";
import Unavailable from "@/components/site/Unavailable";
import { findSharedGuestList } from "@/lib/guests/guest-list";
import { getTranslations } from "@/lib/i18n/server";
import { linkReader, privateMetadata } from "@/lib/invitation/private-link";

/**
 * Liste des invités partagée par l'hôte avec des personnes sans compte
 * (voir lib/guests/guest-list.js). Le jeton du lien suffit ; l'hôte peut le
 * régénérer ou le désactiver. Lecture seule, sans coordonnées.
 */

const readList = linkReader("guest-list", findSharedGuestList);

export async function generateMetadata({ params }) {
  const { token } = await params;
  const [{ found }, { t }] = await Promise.all([readList(token), getTranslations()]);
  const kind = t("guest_list.meta_title");
  if (!found) return privateMetadata(null, { title: kind });

  return privateMetadata(found.event, {
    title: `${kind} · ${found.event.title}`,
    description: t("guest_list.privacy"),
  });
}

export default async function GuestListPage({ params }) {
  const { token } = await params;
  const { found, failed } = await readList(token);

  if (failed) return <Unavailable />;
  if (!found) {
    const { t } = await getTranslations();
    return <ClosedDoor title={t("guest_list.invalid_title")} text={t("guest_list.invalid_desc")} />;
  }

  return (
    <Texts names={["guest_list"]}>
      <SharedGuestList event={found.event} summary={found.summary} guests={found.guests} />
    </Texts>
  );
}
