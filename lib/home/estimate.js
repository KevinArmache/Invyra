import { orderTotal } from "@/lib/pricing/prices";

/** Ce que l'on peut demander depuis l'accueil. */
export const FORMATS = ["digital", "print"];

/** Nombre d'invités que l'on peut saisir. */
export const GUESTS_MAX = 5000;

/**
 * Montant d'une demande : une invitation par invité, et le minimum d'une
 * commande papier.
 *
 * @param {{ guests: number, format: "digital"|"print" }} request
 * @param {object} prices  les tarifs (lib/pricing/prices.js)
 * @returns {{ invited: number, quantity: number, price: number|null, total: number|null, raised: boolean }}
 *   `invited` : le nombre d'invités retenu ; `raised` : la quantité a été
 *   portée au minimum ; `price` et `total` sont null sur devis
 */
export function estimate({ guests, format }, prices) {
  const { price, minimum = 1 } = prices[format];
  const invited = Math.min(GUESTS_MAX, Math.max(1, Math.round(guests) || 1));
  const quantity = Math.max(invited, minimum);
  return { invited, quantity, price, total: orderTotal(quantity, price), raised: quantity > invited };
}
