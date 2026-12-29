/**
 * Événements fictifs qui remplissent un modèle tant qu'il n'est choisi pour
 * aucun événement réel.
 *
 * Module pur, importable côté serveur comme côté client.
 */

/** Dans l'espace connecté : des libellés neutres, une date fixe. */
export const SAMPLE_EVENT = {
  title: "Votre événement",
  eventDate: "2030-06-15T00:00:00.000Z",
  location: "Lieu de réception",
  time: "19:00",
  dressCode: "Tenue de soirée",
  contactPhone: "+243 81 000 0000",
};

const DAY = 86_400_000;
/** Écart entre aujourd'hui et la date fictive des pages publiques. */
const DAYS_AHEAD = 127;

/**
 * Sur les pages publiques : une vraie soirée, toujours à venir. Un aperçu
 * ouvert aujourd'hui comme dans un an montre un compte à rebours qui défile,
 * jamais bloqué à zéro. L'heure est décalée de celle du moment pour que les
 * heures et les minutes affichées ne tombent pas à « 00 ».
 */
export function sampleEvent(now = new Date()) {
  const date = new Date(now.getTime() + DAYS_AHEAD * DAY);
  // Un quart d'heure rond (« 20h45 ») situé 6 h et 21 à 35 min plus tard que
  // maintenant : le compte à rebours affiche des heures et des minutes.
  const quarters = Math.floor((now.getMinutes() + 20) / 15) + 1;
  const hours = (now.getHours() + 6 + Math.floor(quarters / 4)) % 24;
  const minutes = (quarters % 4) * 15;

  return {
    title: "Camille & Antoine",
    // Minuit UTC : même convention que les événements réels (voir createEvent).
    eventDate: `${date.toISOString().slice(0, 10)}T00:00:00.000Z`,
    location: "Domaine de la Roseraie",
    time: `${hours}h${String(minutes).padStart(2, "0")}`,
    dressCode: "Tenue de soirée",
    contactPhone: "+243 81 000 0000",
  };
}
