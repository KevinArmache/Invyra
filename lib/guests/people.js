/**
 * Combien de personnes représente un invité, à chaque étape : ses places,
 * celles qu'il a annoncées, celles qui sont entrées avec lui. Une seule façon
 * de compter, pour que l'accueil, la fiche de l'événement, la liste partagée
 * et le PDF donnent les mêmes nombres.
 *
 * Module pur, importable côté serveur comme côté client.
 */

/** Personnes attendues pour un invité confirmé : sa réponse, sinon ses places. */
export function expectedPeople(guest) {
  return guest.attendingCount ?? guest.seats ?? 1;
}

/**
 * Personnes d'un invité dans une liste : celles qu'il a annoncées s'il vient,
 * aucune s'il a dit non, ses places tant qu'il n'a pas tranché.
 */
export function peopleOf(guest) {
  if (guest.rsvpStatus === "declined") return 0;
  return guest.rsvpStatus === "confirmed" ? expectedPeople(guest) : (guest.seats ?? 1);
}

/** Personnes entrées avec un invité ; zéro tant qu'il n'est pas passé à l'accueil. */
export function enteredPeople(guest) {
  return guest.checkedInAt ? (guest.checkedInCount ?? expectedPeople(guest)) : 0;
}

/** Personnes attendues (celles des confirmés) et personnes entrées, au total. */
export function headcount(guests) {
  let expected = 0;
  let entered = 0;
  for (const guest of guests) {
    if (guest.rsvpStatus === "confirmed") expected += expectedPeople(guest);
    entered += enteredPeople(guest);
  }
  return { expected, entered };
}

/** « 1 personne », « 3 personnes ». */
export function peopleLabel(count, t) {
  return count > 1 ? t("common.people_other").replace("{count}", String(count)) : t("common.people_one");
}
