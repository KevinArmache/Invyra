import { prisma } from "@/lib/prisma";
import { BUSINESS_TIME_ZONE } from "@/lib/site";

/** Jour courant (AAAA-MM-JJ) dans le fuseau de l'activité. */
export function todayKey() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: BUSINESS_TIME_ZONE }).format(new Date());
}

/**
 * Jours déjà pris par au moins un événement, à partir d'aujourd'hui, avec
 * leur nombre d'événements : la date reste possible, plusieurs événements
 * peuvent tomber le même jour. Rien d'autre ne sort d'ici : la page
 * d'accueil est publique.
 *
 * Pas une Server Action, pour la même raison que lib/catalog/data.js.
 *
 * @returns {Promise<Record<string, number> | null>}  AAAA-MM-JJ → nombre ; null
 *   si la base n'a pas répondu : on ne dit rien d'une date qu'on ignore
 */
export async function getBookedDates() {
  try {
    const events = await prisma.event.findMany({
      where: {
        eventDate: { gte: new Date(`${todayKey()}T00:00:00.000Z`) },
        status: { not: "archived" },
      },
      select: { eventDate: true },
    });
    // Les dates sont enregistrées à minuit UTC : le jour se lit donc en UTC.
    const counts = {};
    for (const { eventDate } of events) {
      const key = eventDate.toISOString().slice(0, 10);
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  } catch (error) {
    // La page d'accueil s'affiche même si la base est indisponible.
    console.error("Dates réservées indisponibles :", error.message);
    return null;
  }
}
