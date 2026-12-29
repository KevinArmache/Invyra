/**
 * Réponse d'un invité. Dans la base, `rsvpStatus` est vide tant qu'il n'a rien
 * dit ; à l'écran, cette attente est une réponse comme les autres.
 *
 * Module pur, importable côté serveur comme côté client.
 */

/** Du plus au moins sûr : l'ordre des filtres, de la légende et du lotus. */
export const ANSWERS = ["confirmed", "maybe", "waiting", "declined"];

/** @returns {"confirmed" | "maybe" | "waiting" | "declined"} */
export function answerOf(guest) {
  return ANSWERS.includes(guest.rsvpStatus) ? guest.rsvpStatus : "waiting";
}

/** Compte de chaque réponse, invité par invité. */
export function countAnswers(guests) {
  const counts = { total: guests.length, confirmed: 0, maybe: 0, waiting: 0, declined: 0 };
  for (const guest of guests) counts[answerOf(guest)] += 1;
  return counts;
}

/** « Vient », « Peut-être », « Sans réponse », « Ne vient pas ». */
export function answerLabel(rsvpStatus, t) {
  return t(`common.answer.${answerOf({ rsvpStatus })}`);
}
