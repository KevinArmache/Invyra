import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * Vrai quand le lien unique a reçu le nombre d'inscriptions fixé par l'hôte
 * (Event.publicMaxGuests). Sans limite (lien activé avant elle), jamais.
 *
 * @param {string} eventId
 * @param {number | null} maxGuests
 * @param {object} [db]  client Prisma, ou transaction en cours
 */
export async function isLinkFull(eventId, maxGuests, db = prisma) {
  if (!maxGuests) return false;
  const joined = await db.guest.count({ where: { eventId, source: "link" } });
  return joined >= maxGuests;
}
