import { notFound } from "next/navigation";

import { getEventById } from "@/app/actions/event";
import { getGuests } from "@/app/actions/guest";
import { requireAuth } from "@/app/actions/auth";
import { getCheckInLink } from "@/app/actions/checkin";
import { getPublicLink } from "@/app/actions/public-link";
import { getEventMemories } from "@/app/actions/memories";
import { getStationeryChoices } from "@/lib/catalog/data";
import { countdownTarget } from "@/lib/invitation/document";
import { getTranslations } from "@/lib/i18n/server";
import { getPrices } from "@/lib/pricing/data";
import EventDetailView from "@/components/events/detail/EventDetailView";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const { t } = await getTranslations();
  const event = await getEventById(id).catch(() => null);
  return { title: event?.title ?? t("portal.sidebar.events") };
}

/** Heure de la requête : une donnée, comme la session (voir le tableau de bord). */
function requestTime() {
  return Date.now();
}

export default async function EventDetailPage({ params }) {
  const { id } = await params;
  const session = await requireAuth();

  // Les lectures partent ensemble : en série, la page attendait l'événement
  // avant de demander les invités, puis les souvenirs. Pour un événement
  // inconnu elles échouent aussi : c'est la première qui décide de la 404.
  const reads = Promise.all([
    getGuests(id),
    getCheckInLink(id),
    getPublicLink(id),
    getEventMemories(id),
    getStationeryChoices(),
    getPrices(),
  ]);
  reads.catch(() => {});
  const event = await getEventById(id);
  if (!event) notFound();
  const [guests, checkIn, publicLink, memories, stationery, prices] = await reads;

  // Toute l'équipe travaille sur les mêmes événements : la fiche dit qui a
  // créé celui-ci, sauf à son créateur.
  const { creator } = event;

  // Compte à rebours seulement pour un événement daté, pas encore passé.
  const now = requestTime();
  const target = countdownTarget(event);
  const countdown =
    target && new Date(target).getTime() > now ? { target, now } : null;

  return (
    <EventDetailView
      event={event}
      guests={guests}
      countdown={countdown}
      creator={creator?.id === session.userId ? null : creator}
      checkIn={checkIn}
      publicLink={publicLink}
      memories={memories}
      stationery={stationery}
      prices={prices}
      can={session.permissions}
    />
  );
}
