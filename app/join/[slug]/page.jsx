import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import Texts from "@/components/common/Texts";
import JoinExperience from "@/components/invitation/JoinExperience";
import ClosedDoor from "@/components/site/ClosedDoor";
import Unavailable from "@/components/site/Unavailable";
import { isLinkFull } from "@/lib/guests/capacity";
import { findPublicEvent, joinCookieName } from "@/lib/guests/public-link";
import { getTranslations } from "@/lib/i18n/server";
import { linkReader, privateMetadata } from "@/lib/invitation/private-link";
import { prisma } from "@/lib/prisma";

/**
 * Lien unique d'une invitation (voir app/actions/public-link.js) : la
 * personne saisit son nom et son téléphone, puis arrive sur son invitation
 * personnelle. Revenue sur ce lien depuis le même navigateur, elle y est
 * renvoyée directement.
 */

const readJoin = linkReader("join", findPublicEvent);

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [{ found }, { t }] = await Promise.all([readJoin(slug), getTranslations()]);
  const kind = t("join.meta_title");
  if (!found) return privateMetadata(null, { title: kind });

  return privateMetadata(found.event, {
    title: `${found.event.title} · ${kind}`,
    description: t("join.meta_description"),
  });
}

/**
 * Jeton personnel déjà obtenu par ce navigateur pour cet événement, s'il
 * est toujours valide (l'hôte a pu supprimer l'invité).
 */
async function returningToken(eventId) {
  const token = (await cookies()).get(joinCookieName(eventId))?.value;
  if (!token || token.length > 64) return null;
  const guest = await prisma.guest.findUnique({
    where: { invitationToken: token },
    select: { eventId: true },
  });
  return guest?.eventId === eventId ? token : null;
}

export default async function JoinPage({ params }) {
  const { slug } = await params;
  const { found, failed } = await readJoin(slug);

  if (failed) return <Unavailable />;
  if (!found) {
    const { t } = await getTranslations();
    return <ClosedDoor title={t("join.invalid_title")} text={t("join.invalid_desc")} />;
  }

  // Hors de tout try : redirect() fonctionne en levant une exception.
  const token = await returningToken(found.id);
  if (token) redirect(`/invite/${token}`);

  return (
    <Texts names={["join"]}>
      <JoinExperience
        slug={slug}
        event={found.event}
        maxSeats={found.maxSeats}
        // Complet : la limite d'inscriptions du lien est atteinte.
        full={await isLinkFull(found.id, found.maxGuests)}
      />
    </Texts>
  );
}
