import { ListChecks } from "lucide-react";

import SharedGuestList from "@/components/guests/SharedGuestList";
import InvalidLink from "@/components/invitation/InvalidLink";
import InvitationUnavailable from "@/components/invitation/InvitationUnavailable";
import { findSharedGuestList } from "@/lib/guests/guest-list";
import { getTranslations } from "@/lib/i18n/server";

/**
 * Liste des invités partagée par l'hôte avec des personnes sans compte
 * (voir lib/guests/guest-list.js). Le jeton du lien suffit ; l'hôte peut le
 * régénérer ou le désactiver. Lecture seule, sans coordonnées.
 */

export async function generateMetadata() {
  const { t } = await getTranslations();
  return {
    title: t("guest_list.meta_title"),
    description: t("guest_list.meta_description"),
    // Liste privée : jamais indexée (voir aussi robots.js).
    robots: { index: false, follow: false },
  };
}

export default async function GuestListPage({ params }) {
  const { token } = await params;

  let list;
  try {
    list = await findSharedGuestList(token);
  } catch (error) {
    // La base n'a pas répondu : pas « lien invalide », la personne doit
    // pouvoir réessayer.
    console.error("[guest-list] Chargement impossible :", error.message);
    return <InvitationUnavailable />;
  }

  if (!list) {
    const { t } = await getTranslations();
    return (
      <InvalidLink
        title={t("guest_list.invalid_title")}
        description={t("guest_list.invalid_desc")}
        icon={ListChecks}
      />
    );
  }

  return <SharedGuestList event={list.event} summary={list.summary} guests={list.guests} />;
}
