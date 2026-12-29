/**
 * Tout ce qui se pose sur la table d'accueil tient dans une seule image :
 * des modèles papier de la galerie, puis des photos de fête.
 *
 * `box` : place dans l'image, en pixels (x, y, largeur, hauteur).
 * `size` : taille réelle, en mètres.
 *
 * Module pur : design/3d/atlas.mjs le lit pour fabriquer l'image et le masque
 * de dorure, papers.js pour les afficher.
 */
export const ATLAS_SIDE = 2048;

export const ATLAS = {
  sceau: { box: [8, 8, 592, 840], size: [0.148, 0.21], foil: true },
  soiree: { box: [616, 8, 840, 592], size: [0.21, 0.148], foil: true },
  billet: { box: [616, 616, 840, 396], size: [0.21, 0.099], foil: true },
  kitenge: { box: [1472, 8, 560, 560], size: [0.15, 0.15], foil: true },
  obsidienne: { box: [1472, 584, 340, 220], size: [0.085, 0.055], foil: true },
  kasai: { box: [1472, 820, 340, 220], size: [0.085, 0.055] },
  vitrail: { box: [8, 864, 340, 220], size: [0.085, 0.055] },
  "photo-1": { box: [8, 1100, 360, 540], size: [0.1, 0.15] },
  "photo-2": { box: [384, 1100, 360, 540], size: [0.1, 0.15] },
  "photo-3": { box: [760, 1100, 360, 540], size: [0.1, 0.15] },
  "photo-4": { box: [1136, 1100, 360, 540], size: [0.1, 0.15] },
  "photo-5": { box: [1512, 1100, 528, 352], size: [0.15, 0.1] },
  "photo-6": { box: [1512, 1468, 528, 352], size: [0.15, 0.1] },
};
