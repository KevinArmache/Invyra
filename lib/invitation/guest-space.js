import { directionsPath, stopsOf } from "@/lib/itinerary";

/**
 * Ce qu'un invité peut ouvrir depuis son lien : son billet une fois sa présence
 * confirmée, l'itinéraire si l'événement a un lieu, les souvenirs si les hôtes
 * les ont ouverts.
 *
 * Module pur, importable côté serveur comme côté client.
 */

/** Champs de l'événement à lire pour le savoir. */
export const SPACE_FIELDS = {
  location: true,
  itinerary: true,
  guestbookEnabled: true,
  photosEnabled: true,
};

/** @returns {{ ticket: boolean, directions: boolean, memories: boolean }} */
export function guestSpace({ rsvpStatus, event }) {
  return {
    ticket: rsvpStatus === "confirmed",
    directions: stopsOf(event).length > 0,
    memories: event.guestbookEnabled || event.photosEnabled,
  };
}

/**
 * Les pages de l'invité, dans l'ordre où il s'en sert.
 *
 * @returns {{ key: "invitation"|"ticket"|"directions"|"memories", href: string }[]}
 */
export function guestLinks(token, space) {
  const invitation = `/invite/${token}`;
  return [
    { key: "invitation", href: invitation },
    space.ticket && { key: "ticket", href: `${invitation}/ticket` },
    space.directions && { key: "directions", href: directionsPath(token) },
    space.memories && { key: "memories", href: `${invitation}/memories` },
  ].filter(Boolean);
}
