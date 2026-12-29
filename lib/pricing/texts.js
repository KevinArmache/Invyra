import { formatCount } from "@/lib/i18n/config";
import { formatUsd, lowestLot } from "@/lib/pricing/prices";

/** Une phrase à trous, jusqu'à son point. */
const SENTENCE = /[^.!?]*\{\w+\}[^.!?]*[.!?]?/g;
const HOLE = /\{(\w+)\}/g;

/** Ce qu'un texte peut citer. Null : on ne le sait pas, ou il n'y a rien à dire. */
function facts({ digital, print, cards }, locale) {
  const usd = (amount) => (amount === null ? null : formatUsd(amount, locale));
  const lot = lowestLot(cards);
  return {
    digital_price: usd(digital.price),
    print_price: usd(print.price),
    print_min: print.minimum > 1 ? formatCount(print.minimum, locale) : null,
    card_price: lot ? usd(lot.price) : null,
    card_quantity: lot ? formatCount(lot.quantity, locale) : null,
  };
}

/**
 * Écrit les tarifs dans un texte des dictionnaires, qui les cite par leur nom :
 * `{digital_price}`, `{print_price}`, `{print_min}`, et pour le lot de cartes de
 * visite le moins cher `{card_price}` et `{card_quantity}`.
 *
 * Une phrase dont le tarif n'est pas connu n'est pas écrite. Dans les
 * dictionnaires, un tarif a donc toujours sa phrase à lui, et le reste du texte
 * se lit sans elle.
 *
 * Côté serveur, `t` s'en charge : voir getPricedTranslations (data.js).
 */
export function fillPrices(text, prices, locale) {
  const known = facts(prices, locale);
  const written = text.replace(SENTENCE, (sentence) =>
    [...sentence.matchAll(HOLE)].some(([, name]) => known[name] === null)
      ? ""
      : sentence.replace(HOLE, (hole, name) => known[name] ?? hole),
  );
  return written === text ? text : written.trim();
}
