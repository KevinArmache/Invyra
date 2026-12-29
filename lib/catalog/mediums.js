/**
 * Les trois catalogues publics : leur adresse, leur page dans le menu
 * (components/site/links.js) et la photo de la salle qui les ouvre
 * (public/home). Leurs textes vivent sous `catalog.<medium>`.
 *
 * Module pur, importable côté serveur comme côté client.
 */
export const CATALOGS = {
  digital: { path: "/templates", page: "templates", scene: "opening" },
  print: { path: "/stationery", page: "stationery", scene: "paper" },
  card: { path: "/business-cards", page: "business-cards", scene: "request" },
};

/** Tous ouverts : quand on ne sait pas lesquels ont des modèles (voir data.js). */
export const ALL_CATALOGS = Object.fromEntries(Object.keys(CATALOGS).map((medium) => [medium, true]));

/** Adresse d'un catalogue, avec l'occasion choisie. */
export function catalogHref(medium, category) {
  const { path } = CATALOGS[medium];
  return category ? `${path}?${new URLSearchParams({ category })}` : path;
}

/** Page publique d'un modèle. */
export function publicTemplatePath(medium, id) {
  return `${(CATALOGS[medium] ?? CATALOGS.digital).path}/${id}`;
}
