/**
 * Lecture d'un événement pour les listes : ses comptes, son délai. Module
 * pur, importable côté serveur comme côté client.
 */

const DAY = 86_400_000;

/** États d'un événement, dans l'ordre de sa vie. */
export const EVENT_STATUSES = ["draft", "active", "archived"];

const number = (value) => Number(value) || 0;

/**
 * Réponses d'un événement (ou de plusieurs, additionnées). « Peut-être » est
 * une réponse : seuls les invités qui n'ont rien dit sont en attente. La
 * soustraction est bornée à zéro : des compteurs incohérents ne doivent pas
 * donner une part négative.
 *
 * @param {object | object[]} events  lignes de getEvents ou getEventsPage
 */
export function guestCounts(events) {
  const sum = { total: 0, confirmed: 0, maybe: 0, declined: 0, sent: 0, viewed: 0 };
  for (const event of [events].flat()) {
    sum.total += number(event.guest_count);
    sum.confirmed += number(event.confirmed_count);
    sum.maybe += number(event.maybe_count);
    sum.declined += number(event.declined_count);
    sum.sent += number(event.sent_count);
    sum.viewed += number(event.viewed_count);
  }
  return {
    ...sum,
    waiting: Math.max(0, sum.total - sum.confirmed - sum.maybe - sum.declined),
  };
}

export function percent(part, total) {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

/** « 40 % » en français, « 40% » en anglais. */
export function percentLabel(part, total, t) {
  return t("common.percent").replace("{n}", String(percent(part, total)));
}

/**
 * Jours entre aujourd'hui et l'événement, en jours civils UTC (les dates sont
 * enregistrées ainsi). `today` vient du serveur : le rendu serveur et
 * l'hydratation tombent d'accord.
 *
 * @param {string} today  AAAA-MM-JJ
 * @returns {number|null}
 */
export function daysUntil(eventDate, today) {
  if (!eventDate) return null;
  const day = Date.parse(`${new Date(eventDate).toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.round((day - Date.parse(`${today}T00:00:00Z`)) / DAY);
}

/** « Dans 12 jours », « Demain », « Terminé »… ou null sans date. */
export function countdownLabel(days, t) {
  if (days == null) return null;
  if (days < 0) return t("common.countdown.past");
  if (days === 0) return t("common.countdown.today");
  if (days === 1) return t("common.countdown.tomorrow");
  return t("common.countdown.in_days").replace("{n}", String(days));
}

/**
 * Ce qui manque encore à un événement, dans l'ordre où cela se fait : sa
 * date, son modèle, ses invités, l'envoi. Seule la première étape manquante
 * est rendue, et seulement si la personne a le droit de la faire.
 *
 * Avec un lien unique, les invités s'inscrivent eux-mêmes : il n'y a rien à
 * envoyer, seulement un lien à partager.
 *
 * @param {Record<string, boolean>} can
 * @returns {{ key: string, href: string, count?: number } | null}
 */
export function nextStep(event, can) {
  const href = `/dashboard/events/${event.id}`;
  const { total, sent } = guestCounts(event);

  if (!event.eventDate) {
    return can["event.edit"] ? { key: "date", href: `${href}/edit` } : null;
  }
  if (!event.hasTemplate) {
    return can["event.design"] ? { key: "template", href: `${href}/template` } : null;
  }
  if (event.publicLinkEnabled) {
    return total === 0 && can["guest.link"]
      ? { key: "share", href: `${href}?tab=guests` }
      : null;
  }
  if (total === 0) {
    return can["guest.edit"] ? { key: "guests", href: `${href}?tab=guests` } : null;
  }
  if (sent < total) {
    return can["guest.send"]
      ? { key: "send", href: `${href}?tab=guests`, count: total - sent }
      : null;
  }
  return null;
}

/**
 * Adresse de la liste des événements, avec sa recherche, son filtre, son
 * affichage et sa page. Les valeurs par défaut n'y figurent pas.
 */
export function eventsHref({ query, status, view, page } = {}) {
  const search = new URLSearchParams();
  if (query) search.set("q", query);
  if (status && status !== "all") search.set("status", status);
  if (view === "table") search.set("view", view);
  if (page > 1) search.set("page", String(page));
  const suffix = search.toString();
  return `/dashboard/events${suffix ? `?${suffix}` : ""}`;
}
