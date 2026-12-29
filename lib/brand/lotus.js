/**
 * Le lotus d'Invyra, en vectoriel : la silhouette du logo d'origine, à plat et
 * d'une seule couleur, sans étincelles ni dégradé.
 *
 * Il sert à trois choses, à partir des mêmes tracés :
 *   · la marque (components/common/Lotus.jsx, lib/pdf/Lotus.jsx, icônes et
 *     images de partage de design/) ;
 *   · le lotus des invités (GuestLotus), où chaque point est un invité ;
 *   · le plan de la salle de la page d'accueil, dont les bougies, vues d'en
 *     haut, dessinent ce même lotus (components/home/stage).
 *
 * Module pur, importable partout.
 */

export const LOTUS_VIEWBOX = { width: 100, height: 78 };

/** Tracés pleins, dans un repère de 100 × 78. */
export const LOTUS_PATHS = [
  // Pétale du centre et sa nervure.
  "M50 0C45 5.6 40 13.2 40 22.6C40 31 43.4 38.6 49.3 44.8C46 38.4 43.8 33.2 43.8 27.4C43.8 20.6 46.6 15 50 10.4C53.4 15 56.2 20.6 56.2 27.4C56.2 33.2 54 38.4 50.7 44.8C56.6 38.6 60 31 60 22.6C60 13.2 55 5.6 50 0Z",
  "M50 20.6C48.5 28 48.5 36.2 50 44.6C51.5 36.2 51.5 28 50 20.6Z",
  // Pétales de côté.
  "M7 19.2C5.6 29.4 7.4 41.4 15 50.4C21.6 58.2 31.4 60.8 42 60.2C33.8 58 26.4 54 21.4 47.8C17.2 42.6 15 36.6 14.7 30.3C22.6 31.4 30 34.6 36 40C41.6 45 45.6 51 48.4 57.6C45.9 46.4 40.6 37.4 33 31C25.6 24.8 17 23 7 19.2Z",
  "M93 19.2C94.4 29.4 92.6 41.4 85 50.4C78.4 58.2 68.6 60.8 58 60.2C66.2 58 73.6 54 78.6 47.8C82.8 42.6 85 36.6 85.3 30.3C77.4 31.4 70 34.6 64 40C58.4 45 54.4 51 51.6 57.6C54.1 46.4 59.4 37.4 67 31C74.4 24.8 83 23 93 19.2Z",
  // Nervures de côté, réunies en tige.
  "M25.4 39.1C35 42.4 42.4 50 47 58.4C48 60.2 49 61.6 50 62.6C51 61.6 52 60.2 53 58.4C57.6 50 65 42.4 74.6 39.1C67 43.8 60.8 50.6 56.8 58C54 63.2 51.8 68.4 50 73.6C48.2 68.4 46 63.2 43.2 58C39.2 50.6 33 43.8 25.4 39.1Z",
  // Feuilles du bas.
  "M0 45.3C7 55.4 16.4 60.6 27.6 62.7C38 64.6 47 66.4 50 77.7C47.6 72.6 42.6 70.8 35 69.8C21 68 7.4 62.4 0 45.3Z",
  "M100 45.3C93 55.4 83.6 60.6 72.4 62.7C62 64.6 53 66.4 50 77.7C52.4 72.6 57.4 70.8 65 69.8C79 68 92.6 62.4 100 45.3Z",
];

/** Pied du lotus : tout en part, les points s'allument à partir de là. */
const BASE = [50, 77.7];

/**
 * Lignes médianes des pétales, moitié gauche : des suites de segments de
 * Bézier cubiques [départ, contrôle 1, contrôle 2, arrivée]. La moitié droite
 * est leur reflet.
 */
const HALF_LINES = [
  // Pétale du centre.
  [
    [[50, 5.2], [46, 10.3], [41.9, 17], [41.9, 25]],
    [[41.9, 25], [41.9, 32.2], [44.7, 38.5], [49.2, 44.4]],
  ],
  // Pétale de côté : le bas, la pointe, puis le haut.
  [
    [[42, 60.1], [32.6, 59.4], [24, 56.1], [18.2, 49.1]],
    [[18.2, 49.1], [12.3, 42], [10.3, 33], [10.9, 24.8]],
    [[10.9, 24.8], [19.8, 27.2], [27.8, 29.7], [34.5, 35.5]],
    [[34.5, 35.5], [41.1, 41.2], [45.8, 48.7], [48.2, 56.8]],
  ],
  // Feuille du bas.
  [
    [[1.4, 47.4], [8, 59.2], [14.7, 64], [25.5, 65.6]],
    [[25.5, 65.6], [38, 67.4], [46.4, 68.6], [49.2, 75.2]],
  ],
  // Nervure de côté, jusqu'à la tige.
  [[[26.8, 39.8], [34.6, 43.6], [40.8, 50.3], [45.1, 58.2]]],
];

const mirror = ([x, y]) => [100 - x, y];

/** Toutes les lignes, côté gauche puis leur reflet. */
const LOTUS_LINES = [
  ...HALF_LINES,
  ...HALF_LINES.map((line) => line.map((segment) => segment.map(mirror))),
];

function bezier([p0, p1, p2, p3], t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  ];
}

const STEPS = 40;

/** Ligne échantillonnée : positions et longueur parcourue à chacune. */
function measure(line) {
  const points = [line[0][0]];
  for (const segment of line) {
    for (let i = 1; i <= STEPS; i++) points.push(bezier(segment, i / STEPS));
  }
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i][0] - points[i - 1][0];
    const dy = points[i][1] - points[i - 1][1];
    lengths.push(lengths[i - 1] + Math.hypot(dx, dy));
  }
  return { points, lengths, total: lengths[lengths.length - 1] };
}

const MEASURED = LOTUS_LINES.map(measure);
const TOTAL = MEASURED.reduce((sum, line) => sum + line.total, 0);

/** Position et direction à la distance `at` du début de la ligne. */
function pointAt({ points, lengths }, at) {
  let low = 0;
  let high = lengths.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (lengths[middle] < at) low = middle;
    else high = middle;
  }
  const span = lengths[high] - lengths[low] || 1;
  const ratio = (at - lengths[low]) / span;
  const dx = points[high][0] - points[low][0];
  const dy = points[high][1] - points[low][1];
  return {
    x: points[low][0] + dx * ratio,
    y: points[low][1] + dy * ratio,
    angle: Math.atan2(dy, dx),
  };
}

const round = (value) => Math.round(value * 100) / 100;

/**
 * `count` places réparties à égale distance sur les pétales, du pied du lotus
 * vers ses pointes : allumer les premières fait éclore la fleur. `angle` est
 * la direction du pétale à cet endroit, en radians.
 *
 * Le résultat ne dépend que de `count` : le serveur et le navigateur dessinent
 * la même chose.
 *
 * @param {number} count
 * @returns {Array<{x: number, y: number, angle: number}>} repère de 100 × 78
 */
export function lotusPlaces(count) {
  const wanted = Math.max(0, Math.trunc(count));
  if (wanted === 0) return [];

  // Chaque ligne reçoit sa part, au plus fort reste.
  const shares = MEASURED.map((line, index) => {
    const exact = (line.total / TOTAL) * wanted;
    return { index, whole: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let missing = wanted - shares.reduce((sum, share) => sum + share.whole, 0);
  for (const share of [...shares].sort((a, b) => b.rest - a.rest || a.index - b.index)) {
    if (missing <= 0) break;
    share.whole += 1;
    missing -= 1;
  }

  const result = [];
  for (const { index, whole } of shares) {
    const line = MEASURED[index];
    for (let i = 0; i < whole; i++) {
      const { x, y, angle } = pointAt(line, ((i + 0.5) / whole) * line.total);
      result.push({ x: round(x), y: round(y), angle });
    }
  }

  const distance = ({ x, y }) => Math.hypot(x - BASE[0], y - BASE[1]);
  return result.sort((a, b) => distance(a) - distance(b) || a.x - b.x);
}

/** Les mêmes places, réduites à leur position. */
export function lotusPoints(count) {
  return lotusPlaces(count).map(({ x, y }) => [x, y]);
}
