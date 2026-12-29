import { RESTS } from "@/lib/home/framing";

/**
 * Le trajet de la caméra, une étape par ligne.
 *
 * `at` : moment du récit (2.5 : milieu de la troisième scène). La caméra
 * part de l'étape précédente à `from` (par défaut, dès cette étape) et
 * arrive à `at`. Distances en mètres ; la table d'accueil est en TABLE.
 *
 * `shift` décale l'image sans tourner la caméra : le sujet laisse la place
 * au texte. `rest` : sa place sur un écran debout trop court pour elle
 * (lib/home/framing.js). `focus` : ce qui est net, à quelle distance.
 */

/** Centre du plateau de la table d'accueil. */
export const TABLE = [0, 0.76, 13];

/** Seuil de la porte d'entrée. */
export const DOOR = [0, 0, 19.5];

const near = (x, y, z) => [TABLE[0] + x, TABLE[1] + y, TABLE[2] + z];

/** Un trajet par forme d'écran (lib/home/framing.js). */
export const TRACKS = {
  wide: [
    { at: 0, eye: near(0.13, 0.165, 0.76), look: near(0.062, 0.07, 0.02), fov: 25, focus: 0.76, aperture: 0.012, shift: [0.46, 0.02] },
    { at: 0.98, from: 0.1, eye: near(0.05, 0.14, 0.64), look: near(0.012, 0.075, 0), fov: 25, focus: 0.64, aperture: 0.012, shift: [0.42, 0] },
    { at: 1.38, from: 1.08, eye: near(0.03, 0.2, 0.74), look: near(0.01, 0.13, 0), fov: 25, focus: 0.74, aperture: 0.012, shift: [0.36, 0] },
    { at: 2.02, from: 1.58, eye: [1.4, 3.5, 17.0], look: [0.5, 0.4, 4.2], fov: 38, focus: 12, aperture: 0.05, shift: [0.2, -0.04] },
    { at: 2.62, eye: [0.7, 3.1, 17.6], look: [0.3, 0.6, 4.2], fov: 38, focus: 12, aperture: 0.05, shift: [0.18, -0.04] },
    { at: 3.04, from: 2.66, eye: [0, 1.8, 27.2], look: [0, 2.12, 19.5], fov: 38, focus: 8, aperture: 0.03, shift: [0.26, 0] },
    { at: 3.28, eye: [0, 1.8, 26.6], look: [0, 2.1, 19.5], fov: 38, focus: 8, aperture: 0.03, shift: [0.26, 0] },
    { at: 3.74, from: 3.36, eye: [0, 1.62, 18.4], look: [0, 1.0, 9], fov: 38, focus: 9, aperture: 0.04, shift: [0.1, 0], ease: "power1.inOut" },
    { at: 4.02, from: 3.74, eye: near(-0.13, 0.64, 0.91), look: near(0.01, 0.01, 0.03), fov: 32, focus: 1.08, aperture: 0.03, shift: [0.46, -0.02] },
    { at: 4.66, eye: near(0.15, 0.57, 0.94), look: near(0.01, 0.01, 0.03), fov: 32, focus: 1.08, aperture: 0.03, shift: [0.46, -0.02] },
    { at: 5.02, from: 4.66, eye: near(-0.1, 0.68, 0.67), look: near(-0.04, 0, 0.03), fov: 32, focus: 0.94, aperture: 0.03, shift: [0.46, 0] },
    { at: 5.55, eye: near(-0.24, 0.7, 0.6), look: near(-0.04, 0, 0.03), fov: 32, focus: 0.94, aperture: 0.03, shift: [0.46, 0] },
    { at: 5.98, from: 5.55, eye: near(-0.3, 0.34, 0.3), look: [0, 1.3, 0], fov: 38, focus: 1, aperture: 0.05, shift: [0, 0.1] },
    { at: 6.6, eye: near(0.3, 0.5, 0.3), look: [0, 1.3, 0], fov: 38, focus: 1, aperture: 0.05, shift: [0, 0.1] },
    { at: 7.8, from: 6.6, eye: [0, 60, 1.3], look: [0, 0, 1.2], fov: 42, focus: 60, aperture: 0.05, shift: [0, 0.3] },
  ],
  upright: [
    { at: 0, eye: near(0.5, 0.21, 0.98), look: near(0.05, 0.07, 0.03), fov: 34, focus: 1.06, aperture: 0.012, shift: [0, -0.15] },
    { at: 0.98, from: 0.1, eye: near(0.2, 0.17, 0.9), look: near(0.012, 0.075, 0), fov: 34, focus: 0.9, aperture: 0.012, shift: [0, -0.32] },
    { at: 1.38, from: 1.08, eye: near(0.08, 0.2, 0.98), look: near(0.01, 0.12, 0), fov: 34, focus: 0.98, aperture: 0.012, shift: [0, -0.26] },
    { at: 2.02, from: 1.58, eye: [0.6, 5.2, 19.5], look: [0, 0.4, 4], fov: 46, focus: 14, aperture: 0.05, shift: [0, -0.04], rest: RESTS.replies },
    { at: 2.62, eye: [0.2, 4.4, 19.2], look: [0, 0.5, 4], fov: 46, focus: 14, aperture: 0.05, shift: [0, -0.04], rest: RESTS.replies },
    { at: 3.04, from: 2.66, eye: [0, 1.8, 32.4], look: [0, 2.05, 19.5], fov: 46, focus: 13, aperture: 0.03, shift: [0, -0.1] },
    { at: 3.28, eye: [0, 1.8, 31.6], look: [0, 2.05, 19.5], fov: 46, focus: 12, aperture: 0.03, shift: [0, -0.1] },
    { at: 3.74, from: 3.36, eye: [0, 1.62, 18.8], look: [0, 1.0, 9], fov: 46, focus: 10, aperture: 0.04, shift: [0, 0], ease: "power1.inOut" },
    { at: 4.02, from: 3.74, eye: near(-0.08, 0.92, 1.06), look: near(-0.012, 0, 0.03), fov: 46, focus: 1.4, aperture: 0.03, shift: [0, -0.52] },
    { at: 4.66, eye: near(0.1, 0.88, 1.08), look: near(-0.012, 0, 0.03), fov: 46, focus: 1.4, aperture: 0.03, shift: [0, -0.52] },
    { at: 5.02, from: 4.66, eye: near(-0.1, 0.86, 0.79), look: near(-0.095, 0, 0.02), fov: 46, focus: 1.2, aperture: 0.03, shift: [0, -0.36] },
    { at: 5.55, eye: near(-0.22, 0.87, 0.74), look: near(-0.095, 0, 0.02), fov: 46, focus: 1.2, aperture: 0.03, shift: [0, -0.36] },
    { at: 5.98, from: 5.55, eye: near(-0.2, 0.4, 0.4), look: [0, 1.3, 0], fov: 46, focus: 1, aperture: 0.05, shift: [0, 0.16] },
    { at: 6.6, eye: near(0.2, 0.56, 0.4), look: [0, 1.3, 0], fov: 46, focus: 1, aperture: 0.05, shift: [0, 0.16] },
    { at: 7.8, from: 6.6, eye: [0, 77, 1.3], look: [0, 0, 1.2], fov: 46, focus: 77, aperture: 0.05, shift: [0, 0.38], rest: RESTS.lotus },
  ],
};
