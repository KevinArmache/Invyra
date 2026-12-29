/**
 * Ce que la page et la salle en 3D partagent.
 *
 * La scène le lit à chaque image, la page l'écrit au défilement : aucun rendu
 * React n'a lieu entre les deux. Module sans dépendance : il part avec la
 * page, la 3D le retrouve quand elle arrive.
 */
export const stage = {
  /** Avancement demandé par le défilement : 0 au début de la première scène,
   *  1 au début de la deuxième… */
  time: 0,
  /** Le même, amorti : ce que la scène et la page montrent vraiment. */
  shown: 0,
  /** Heure imposée, pour photographier une scène (design/3d/stills.mjs). */
  held: null,
  /** Bougies allumées, d'après les réponses affichées. */
  lit: 0,
  /** Prénom écrit sur l'enveloppe, et avancement de son écriture (0 à 1). */
  name: "",
  written: 1,
  /** Pointeur, de -1 à 1. */
  pointer: { x: 0, y: 0 },
  /** Penchant des flammes, et vacillement de la bougie de la table. */
  wind: 0,
  glow: 1,
  /** Mise au point (mètres) et ouverture : le flou des flammes. */
  focus: 1,
  aperture: 0.01,
  /** Force de la lune, par les fenêtres. */
  moon: 1,
  /** Porte d'entrée : 0 fermée, 1 ouverte. */
  door: 1,
  /** Hauteur de l'écran quand les barres du navigateur sont sorties, en pixels. */
  screen: 0,
  /** Cadre de la page où l'invitation vient se poser : { x, y, width, height }. */
  frame: null,
};

/** Avancement à l'intérieur d'une scène, de 0 à 1. */
export function progressOf(scene, time = stage.shown) {
  return Math.min(1, Math.max(0, time - scene));
}

/** Progression douce entre deux instants d'une scène. */
export function span(value, from, to) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// ── Le prénom ───────────────────────────────────────────────────────────────

const readers = new Set();

/** Change le prénom et prévient tout ce qui l'écrit : page, enveloppe, billet. */
export function writeName(value) {
  stage.name = value;
  for (const reader of readers) reader();
}

export function watchName(reader) {
  readers.add(reader);
  return () => readers.delete(reader);
}

// ── L'image ─────────────────────────────────────────────────────────────────

const frames = new Set();

/**
 * Appelle `draw(shown)` à chaque image tant que le récit suit le défilement,
 * puis `draw(null)` quand il s'arrête : la page reprend son état fixe.
 */
export function watchStory(draw) {
  frames.add(draw);
  return () => frames.delete(draw);
}

export function drawStory(shown) {
  for (const draw of frames) draw(shown);
}
