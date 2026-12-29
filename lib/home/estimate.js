import { DIGITAL_PRICE_USD, PRINT_MIN_QUANTITY, PRINT_PRICE_USD } from "@/lib/site";

export const FORMATS = {
  digital: { price: DIGITAL_PRICE_USD, minimum: 1 },
  print: { price: PRINT_PRICE_USD, minimum: PRINT_MIN_QUANTITY },
};

/** Nombre d'invités que l'on peut saisir. */
export const GUESTS_MAX = 5000;

/**
 * Montant d'une demande : une invitation par invité, et le minimum d'une
 * commande papier.
 *
 * @param {{ guests: number, format: "digital"|"print" }} request
 * @returns {{ invited: number, quantity: number, price: number, total: number, raised: boolean }}
 *   `invited` : le nombre d'invités retenu ; `raised` : la quantité a été
 *   portée au minimum.
 */
export function estimate({ guests, format }) {
  const { price, minimum } = FORMATS[format];
  const invited = Math.min(GUESTS_MAX, Math.max(1, Math.round(guests) || 1));
  const quantity = Math.max(invited, minimum);
  return { invited, quantity, price, total: quantity * price, raised: quantity > invited };
}
