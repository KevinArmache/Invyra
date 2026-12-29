/**
 * Couleurs d'Invyra, « Nuit de réception », pour tout ce qui ne lit pas la
 * feuille de style : e-mails, PDF, images de partage, manifeste, éditeur de
 * code, scène 3D. Les mêmes valeurs sont dans app/globals.css, sous forme de
 * variables : changer l'une demande de changer l'autre.
 *
 * Règle de lecture, partout la même :
 *   · la nuit est la salle, donc nos outils ;
 *   · l'ivoire est le papier, donc ce que l'invité reçoit ;
 *   · la flamme désigne une action, une sélection, une présence ;
 *   · le métal ne sert qu'aux filets, jamais au texte sur ivoire.
 *
 * Module pur, importable partout.
 */
export const PALETTE = {
  // La nuit, du fond de la salle au texte.
  night950: "#070f0d",
  night900: "#0a1512",
  night850: "#0f1d19",
  night800: "#152722",
  night700: "#213831",
  night600: "#34524a",
  night500: "#5a7d71",
  night400: "#8da79d",
  night300: "#b4c6be",
  night100: "#e6e3d6",

  // Le papier et ce qu'on y écrit.
  ivory: "#f3eee2",
  ivoryShade: "#e8e0cd",
  paperLine: "#cfc3a6",
  paperInk: "#12211c",
  paperSoft: "#4f5f57",
  paperMuted: "#8b7f63",
  paperMetal: "#74541c",
  paperFlame: "#8a4510",

  // La lumière et le métal.
  flame: "#ffc46b",
  flameBright: "#ffdfa3",
  metal: "#b98a3e",

  // Les états.
  positive: "#7bd8a0",
  negative: "#f07f73",
  info: "#9cc3e0",
  caution: "#f0935a",
};
