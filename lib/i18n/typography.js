/**
 * La typographie des textes d'Invyra, posée une seule fois pour tout le site.
 *
 * Les dictionnaires et les e-mails s'écrivent comme au clavier, avec une
 * apostrophe droite et des espaces ordinaires. Ici, l'apostrophe devient
 * courbe et, en français, les espaces qui ne doivent pas se couper deviennent
 * insécables : « Prêt ? » ne renvoie jamais son point d'interrogation à la
 * ligne.
 *
 * Module pur, importable partout.
 */

const NBSP = "\u00a0";

/** Une adresse écrite dans un texte se recopie : on n'y touche pas. */
const APOSTROPHE = /\S*@\S*|\S+:\/\/\S*|'/g;

const BEFORE_MARK = / (?=[:;!?»])/g;
const AFTER_QUOTE = /« /g;
/** « 25 Mo », « {size} Mo », « 18 h », « 30 % ». */
const BEFORE_UNIT = /([\d}]) (?=(?:Mo|mm|cm|g|h|%|\$)(?![\p{L}\d]))/gu;
/** « 200 000 ». */
const THOUSANDS = /(\d) (?=\d{3}(?!\d))/g;

export function typeset(text, locale = "fr") {
  const curved = text.replace(APOSTROPHE, (match) => (match === "'" ? "’" : match));
  if (locale !== "fr") return curved;
  return curved
    .replace(BEFORE_MARK, NBSP)
    .replace(AFTER_QUOTE, `«${NBSP}`)
    .replace(BEFORE_UNIT, `$1${NBSP}`)
    .replace(THOUSANDS, `$1${NBSP}`);
}

/**
 * Des faits courts à la suite, sans ceux qui manquent : « Mariage · 12 mai ».
 * Le point tient au mot qui le précède : il ne commence jamais une ligne.
 *
 * @param {Array<string | false | null | undefined>} facts
 */
export function dotted(facts) {
  return facts.filter(Boolean).join(`${NBSP}· `);
}

/** Tous les textes d'un dictionnaire, quelle que soit leur profondeur. */
export function typesetAll(node, locale) {
  if (typeof node === "string") return typeset(node, locale);
  if (Array.isArray(node)) return node.map((item) => typesetAll(item, locale));
  return Object.fromEntries(
    Object.entries(node).map(([key, value]) => [key, typesetAll(value, locale)]),
  );
}

/** Les textes d'un fragment HTML déjà échappé ; ses balises restent telles quelles. */
export function typesetHtml(html, locale = "fr") {
  return html.replace(/<!--[\s\S]*?-->|<[^>]*>|[^<]+/g, (part) =>
    part.startsWith("<") ? part : typeset(part.replaceAll("&#39;", "'"), locale),
  );
}
