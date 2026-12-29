import { headers } from "next/headers";

import { getInvitationByToken } from "@/app/actions/invitation";
import InvitationExperience from "@/components/invitation/InvitationExperience";
import ClosedDoor from "@/components/site/ClosedDoor";
import Unavailable from "@/components/site/Unavailable";
import { PALETTE } from "@/lib/brand/palette";
import { getTranslations } from "@/lib/i18n/server";
import { eventLook, linkReader, privateMetadata } from "@/lib/invitation/private-link";

/**
 * Robots qui génèrent l'aperçu d'un lien partagé (WhatsApp, iMessage,
 * réseaux sociaux…). Leur visite ne doit pas compter comme une ouverture par
 * l'invité.
 */
const LINK_PREVIEW_BOTS =
  /bot|crawler|spider|facebookexternalhit|whatsapp|telegram|slack|discord|linkedin|skypeuripreview|embedly|pinterest|google-pagerenderer|vkshare/i;

const readInvitation = linkReader("invite", async (token) => {
  const userAgent = (await headers()).get("user-agent") ?? "";
  return getInvitationByToken(token, { markViewed: !LINK_PREVIEW_BOTS.test(userAgent) });
});

// Pas de generateViewport : une couleur de barre lue en base retarderait
// l'envoi de toute la page (Next attend le viewport avant le premier octet),
// et donc l'écran de chargement. InvitationExperience pose la couleur du
// modèle côté client.

export async function generateMetadata({ params }) {
  const { token } = await params;
  const [{ found }, { t }] = await Promise.all([readInvitation(token), getTranslations()]);
  const kind = t("invite.meta_title");
  if (!found) return privateMetadata(null, { title: kind });

  return privateMetadata(found.event, {
    title: `${found.event.title} · ${kind}`,
    description: t("invite.meta_description").replace("{name}", found.guest.name),
  });
}

export default async function InvitationPage({ params, searchParams }) {
  const [{ token }, { welcome }, { t }] = await Promise.all([
    params,
    searchParams,
    getTranslations(),
  ]);
  const { found, failed } = await readInvitation(token);

  if (failed) return <Unavailable />;
  if (!found) {
    return <ClosedDoor title={t("invite.invalid_title")} text={t("invite.invalid_desc")} />;
  }
  // Les hôtes n'ont pas encore choisi leur modèle.
  if (!found.event.invitationTemplate) {
    return <ClosedDoor title={t("invite.preparing_title")} text={t("invite.preparing_desc")} />;
  }

  const { background, accent } = eventLook(found.event);
  return (
    <InvitationExperience
      token={token}
      event={found.event}
      guest={found.guest}
      ticket={found.ticket}
      space={found.space}
      background={background ?? PALETTE.night900}
      accent={accent}
      // Arrivée depuis le lien unique, juste après l'inscription.
      welcome={welcome === "1"}
    />
  );
}
