/**
 * La soirée que raconte la page d'accueil : toujours la même, du premier oui
 * au dernier. Les textes de la page et la salle en 3D lisent les mêmes
 * chiffres, pour que le compteur et les bougies disent la même chose.
 *
 * Module pur, importable partout.
 */

/** Le visiteur qui n'écrit pas de prénom invite Sophie. */
export const DEFAULT_GUEST = "Sophie";
export const GUEST_MAX = 18;

/** Scènes, dans l'ordre du défilement : l'ancre de chacune et son numéro. */
export const SCENES = ["envelope", "opening", "replies", "arrival", "paper", "memories", "request", "lotus"];

/** Ancres de l'ancienne page d'accueil : les liens déjà partagés mènent encore quelque part. */
export const OLD_ANCHORS = {
  opening: ["templates"],
  replies: ["features", "how-it-works"],
  paper: ["stationery", "business-cards"],
  request: ["pricing", "availability"],
};

/**
 * Hauteur de chaque scène, en centièmes d'écran. Le premier écran d'une scène
 * est son texte ; le reste est le temps pendant lequel elle reste en place.
 * Le carton-réponse prend la hauteur de son contenu.
 */
export const LENGTHS = { envelope: 100, opening: 290, replies: 270, arrival: 250, paper: 175, memories: 165, lotus: 190 };

/** Une bougie par personne présente. */
export const PRESENT = 186;
export const MAYBE = 8;
export const ABSENT = 14;
export const INVITED = PRESENT + MAYBE + ABSENT;

/**
 * Qui répond, dans l'ordre. `name` vide : le prénom écrit sur l'enveloppe.
 * `at` : moment de la troisième scène où la réponse arrive.
 */
export const REPLIES = [
  { name: null, seats: 1, answer: "confirmed", channel: "whatsapp" },
  { name: "Grâce Mbuyi", seats: 2, answer: "confirmed", channel: "whatsapp" },
  { name: "Patrick Ilunga", seats: 1, answer: "confirmed", channel: "email" },
  { name: "Nadège Kabongo", seats: 4, answer: "confirmed", channel: "whatsapp" },
  { name: "Christian Tshibangu", seats: 1, answer: "declined", channel: "whatsapp" },
  { name: "Jonathan Mukendi", seats: 1, answer: "maybe", channel: "email" },
  { name: "Merveille Luzolo", seats: 5, answer: "confirmed", channel: "whatsapp" },
].map((reply, index) => ({ ...reply, at: 0.03 + index * 0.042 }));

/** Les autres répondent ensuite, tous ensemble, entre ces deux moments. */
const CROWD = [0.32, 0.56];

const ramp = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/**
 * Réponses reçues à un moment de la troisième scène (0 à 1). `lit` est le
 * nombre de bougies, à fractions : la dernière est en train de s'allumer.
 */
export function repliesAt(progress) {
  const count = { confirmed: 0, maybe: 0, declined: 0 };
  let rows = 0;
  for (const { at, seats, answer } of REPLIES) {
    count[answer] += seats * ramp(progress, at, at + 0.03);
    if (progress >= at) rows += 1;
  }
  const first = { ...count };
  const crowd = ramp(progress, ...CROWD);
  const swell = crowd * crowd * (3 - 2 * crowd);
  count.confirmed += (PRESENT - first.confirmed) * swell;
  count.maybe += (MAYBE - first.maybe) * swell;
  count.declined += (ABSENT - first.declined) * swell;
  return { rows, others: swell > 0, lit: count.confirmed, ...count };
}

/** Porte d'entrée, à un moment du récit : 1 ouverte, 0 fermée. */
export function doorAt(time) {
  const closing = ramp(time, 2.86, 3.04);
  const opening = ramp(time, 3.3, 3.47);
  const smooth = (t) => t * t * (3 - 2 * t);
  return time < 3.17 ? 1 - smooth(closing) : smooth(opening);
}

/** Invités arrivés, à un moment de la quatrième scène. */
export function arrivedAt(progress) {
  if (progress < 0.27) return 0;
  return Math.round(1 + (PRESENT - 1) * ramp(progress, 0.34, 0.6) ** 1.6);
}

/** Prénom affiché : ce que le visiteur a écrit, sinon Sophie. */
export function guestName(value) {
  return value.replace(/\s+/g, " ").trim().slice(0, GUEST_MAX) || DEFAULT_GUEST;
}
