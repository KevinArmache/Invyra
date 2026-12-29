/**
 * Trois façons de voir la page d'accueil :
 *   · full  : la salle en 3D, qui suit le défilement ;
 *   · light : les mêmes scènes en images fixes, sans code 3D téléchargé ;
 *   · calm  : images fixes, aucun mouvement.
 *
 * Le niveau se choisit tout seul, avant le premier affichage (LEVEL_SCRIPT),
 * d'après l'appareil et la connexion. Le visiteur peut passer de la 3D aux
 * images, et l'inverse, en bas de la page : son choix est gardé dans son
 * navigateur.
 *
 * Module pur, importable partout.
 */

export const LEVEL_KEY = "invyra_scene";

/** En dessous de cette hauteur, une scène ne tient pas dans l'écran (voir `story:` dans app/globals.css). */
export const TALL_ENOUGH = "(min-height: 540px)";

/**
 * Écrite en JavaScript ancien et sans rien d'extérieur : la page l'exécute
 * telle quelle, avant le chargement du site.
 */
export function detectLevel(key) {
  var saved = null;
  try {
    saved = window.localStorage.getItem(key);
  } catch {
    // Stockage refusé : le choix se refait à chaque visite.
  }
  if (saved === "full" || saved === "light" || saved === "calm") return saved;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "calm";

  var network = navigator.connection || {};
  var slow = network.saveData || /(^|-)(2g|3g)$/.test(network.effectiveType || "");
  // Chrome et Android seulement ; ailleurs, on se fie au processeur.
  var smallMemory = navigator.deviceMemory && navigator.deviceMemory < 4;
  var fewCores = navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4;
  if (!window.WebGL2RenderingContext || slow || smallMemory || fewCores) return "light";
  return "full";
}

/** À placer en tête de la page : la mise en page dépend du niveau. */
export const LEVEL_SCRIPT = `(function(){var d=document.documentElement;try{d.dataset.scene=(${detectLevel.toString()})(${JSON.stringify(LEVEL_KEY)})}catch(e){d.dataset.scene="light"}})()`;
