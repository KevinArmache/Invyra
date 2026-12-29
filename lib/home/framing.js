/**
 * Où se pose l'image de la salle sur l'écran.
 *
 * Écran couché : elle en prend toute la largeur, comme les textes, qui se
 * tiennent donc toujours à côté du sujet. Écran debout : elle en prend la
 * hauteur ; et comme les textes gardent leur taille quand l'écran raccourcit
 * (un téléphone, barres du navigateur sorties), elle rétrécit pour rester
 * sous eux.
 *
 * Les photos (components/home/Still.jsx) et la caméra
 * (components/home/stage/camera.js) suivent la même règle : l'une remplace
 * l'autre sans que rien ne bouge.
 *
 * Module pur, importable partout.
 */

/** Écran debout, jusqu'à cette proportion (`upright:` dans app/globals.css). */
export const IS_UPRIGHT = "(max-aspect-ratio: 13/10)";
export const isUpright = ({ width, height }) => width / height <= 13 / 10;

/** Les deux écrans pour lesquels les scènes sont dessinées, en pixels. */
export const SCREENS = {
  wide: { width: 1600, height: 1000 },
  upright: { width: 668, height: 836 },
};

/** Hauteur que les textes prennent en haut d'un écran debout. */
const TEXT = 240;
const SCALE = SCREENS.upright.height / (SCREENS.upright.height - TEXT);

/** Hauteur de l'image sur un écran debout, en CSS (voir `placePicture`). */
export const UPRIGHT_HEIGHT = `min(100%, (100% - ${TEXT}px) * ${SCALE.toFixed(4)})`;

/**
 * Place de chaque image debout dans la hauteur qui reste : 1 tout en bas, 0
 * tout en haut. La caméra passe de l'une à l'autre (`rest` dans stage/track.js).
 */
export const RESTS = { envelope: 1, opening: 1, replies: 0.3, arrival: 1, paper: 1, memories: 1, request: 1, lotus: 0.3 };

/** Couchée, l'image garde son pied au bord de l'écran ; le lotus remonte. */
const WIDE_REST = 1;
export const LOTUS_REST = 0.4;

/**
 * Rectangle de l'image, en pixels, depuis le coin haut gauche de l'écran.
 *
 * @param {{ width: number, height: number }} screen
 * @param {number} rest   voir RESTS
 * @param {number} whole  1 : elle se voit en entier, même sur un écran très large
 */
export function placePicture(screen, rest, whole) {
  if (isUpright(screen)) {
    const height = Math.min(screen.height, (screen.height - TEXT) * SCALE);
    const width = (height * SCREENS.upright.width) / SCREENS.upright.height;
    return { left: (screen.width - width) / 2, top: (screen.height - height) * rest, width, height };
  }
  const ratio = SCREENS.wide.width / SCREENS.wide.height;
  const over = Math.max(0, screen.width / ratio - screen.height);
  const height = screen.width / ratio - over * whole;
  const width = height * ratio;
  // Trop haute pour l'écran, elle déborde autant en haut qu'en bas.
  const wideRest = over > 0 ? 0.5 : WIDE_REST + (LOTUS_REST - WIDE_REST) * whole;
  return { left: (screen.width - width) / 2, top: (screen.height - height) * wideRest, width, height };
}
