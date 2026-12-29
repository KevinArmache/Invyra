import "server-only";

import { nanoid } from "nanoid";

import { answerOf, countAnswers } from "@/lib/guests/answers";
import { headcount, peopleOf } from "@/lib/guests/people";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/site";

/**
 * Liste des invités partagée par lien : /guest-list/<jeton>.
 *
 * L'hôte crée ce lien depuis la section du lien unique et le confie à des
 * personnes sans compte Invyra (protocole, famille, partenaires). La page
 * est en lecture seule et ne montre que les noms, le nombre de personnes,
 * la réponse et l'arrivée de chaque invité : téléphones, e-mails et mots
 * laissés aux hôtes restent privés.
 *
 * Régénérer le lien coupe l'ancien ; le désactiver le supprime.
 */

export function newGuestListToken() {
  return nanoid(24);
}

export function guestListUrl(token) {
  return token ? `${SITE_URL}/guest-list/${token}` : null;
}

/**
 * Liste partagée d'un jeton, ou null pour un lien inconnu, régénéré ou
 * désactivé. Une erreur de base remonte telle quelle, pour que la page la
 * distingue d'un lien invalide.
 *
 * @returns {Promise<null | {
 *   event: { title: string, eventDate: Date | null, time: string | null, location: string | null },
 *   summary: { total: number, max: number | null, confirmed: number, maybe: number, waiting: number, declined: number, expected: number, arrived: number },
 *   guests: Array<{ id: string, name: string, people: number, answer: "confirmed"|"maybe"|"waiting"|"declined", arrivedAt: Date | null }>,
 * }>}
 */
export async function findSharedGuestList(token) {
  if (typeof token !== "string" || token.length < 16 || token.length > 64) return null;

  const event = await prisma.event.findUnique({
    where: { guestListToken: token },
    select: {
      title: true,
      eventDate: true,
      time: true,
      location: true,
      publicLinkEnabled: true,
      publicMaxGuests: true,
      guests: {
        select: {
          id: true,
          name: true,
          source: true,
          seats: true,
          attendingCount: true,
          rsvpStatus: true,
          checkedInAt: true,
          checkedInCount: true,
        },
      },
    },
  });
  if (!event) return null;

  // Maximum d'invités : la limite d'inscriptions du lien unique, plus les
  // invités ajoutés par l'hôte, qu'elle ne compte pas. Aucun maximum quand
  // l'événement fonctionne avec une liste prévue.
  const hostCount = event.guests.filter((guest) => guest.source !== "link").length;
  const linkMode = event.publicLinkEnabled || hostCount < event.guests.length;
  const max = linkMode && event.publicMaxGuests ? event.publicMaxGuests + hostCount : null;

  const { expected, entered } = headcount(event.guests);
  const summary = { ...countAnswers(event.guests), max, expected, arrived: entered };
  const guests = event.guests
    .map((guest) => ({
      id: guest.id,
      name: guest.name,
      people: peopleOf(guest),
      answer: answerOf(guest),
      arrivedAt: guest.checkedInAt,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr", { sensitivity: "base" }));

  return {
    event: {
      title: event.title,
      eventDate: event.eventDate,
      time: event.time,
      location: event.location,
    },
    summary,
    guests,
  };
}
