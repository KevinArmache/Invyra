import { languageTag } from "@/lib/i18n/config";

/**
 * Les tarifs d'Invyra, en dollars US. L'administrateur les règle dans
 * Administration › Tarifs, la base les garde (voir data.js), et tout ce qui
 * affiche un prix les reçoit sous cette forme : l'accueil, les catalogues, les
 * pages des modèles, l'onglet Papier d'un événement, les demandes WhatsApp et
 * les données structurées.
 *
 *   `digital.price`   par invitation en ligne
 *   `print.price`     par invitation papier ; `print.minimum`, la plus petite
 *                     commande (1 : pas de minimum)
 *   `cards`           cartes de visite : le prix du lot pour chaque quantité, le
 *                     même pour tous les modèles et tous les papiers
 *
 * Un prix vaut null quand il est « sur devis », ou quand la base n'a pas
 * répondu : mieux vaut le demander que lire un ancien prix.
 *
 * Module pur, importable côté serveur comme côté client.
 */

/** Tant que l'administrateur n'a rien enregistré. */
export const DEFAULT_PRICES = {
  digital: { price: 1 },
  print: { price: 2.5, minimum: 100 },
  cards: [100, 250, 500, 1000].map((quantity) => ({ quantity, price: null })),
};

/** Quand la base n'a pas répondu. */
export const UNKNOWN_PRICES = {
  digital: { price: null },
  print: { price: null, minimum: 1 },
  cards: DEFAULT_PRICES.cards,
};

/** Quantités de cartes de visite que l'on peut proposer. */
export const LOTS_MAX = 8;

// Limites citées dans les refus (`errors.price_*`, dans locales/).
const AMOUNT_MAX = 10_000;
const MINIMUM = { min: 1, max: 5_000 };
const LOT = { min: 10, max: 100_000 };

/**
 * Un montant tel qu'on l'écrit : « 2,50 », « 2.5 $ », 2.5.
 *
 * @returns {number | null | undefined}  null s'il est vide, undefined s'il est
 *   illisible ou hors limites
 */
function readAmount(typed) {
  const text = String(typed ?? "").replace(/[\s$]/g, "");
  if (!text) return null;
  const amount = /^\d+([.,]\d{0,2})?$/.test(text) ? Number(text.replace(",", ".")) : 0;
  return amount > 0 && amount <= AMOUNT_MAX ? amount : undefined;
}

/** Un montant prêt à corriger dans un champ : « 2,50 », ou rien s'il est sur devis. */
export function writeAmount(amount, locale) {
  if (amount === null) return "";
  const text = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return locale === "en" ? text : text.replace(".", ",");
}

/** Un nombre entier entre deux bornes, ou undefined. */
function readCount(typed, { min, max }) {
  const text = String(typed ?? "").replace(/\s/g, "");
  const count = /^\d+$/.test(text) ? Number(text) : 0;
  return count >= min && count <= max ? count : undefined;
}

/** Un lot de cartes de visite ; ce qui est refusé vaut undefined. */
export function readLot(lot) {
  return { quantity: readCount(lot?.quantity, LOT), price: readAmount(lot?.price) };
}

/**
 * Lit des tarifs, saisis dans le formulaire ou gardés en base : une seule règle
 * pour l'écran, pour l'action qui enregistre et pour la lecture.
 *
 * @param {object} input  même forme que DEFAULT_PRICES, en nombres ou en texte
 * @returns {{ prices: typeof DEFAULT_PRICES, refusals: Record<string, string> }}
 *   `refusals` : par champ (« print.price », « cards.0.quantity »), dans l'ordre
 *   de l'écran, le code du refus (`errors.<code>`) ; ce champ manque à `prices`
 */
export function readPrices(input) {
  const refusals = {};

  /** Un montant refusé vaut null, comme un prix sur devis. */
  function keepAmount(field, amount) {
    if (amount === undefined) refusals[field] = "price_amount";
    return amount ?? null;
  }

  const digital = keepAmount("digital.price", readAmount(input?.digital?.price));
  const print = keepAmount("print.price", readAmount(input?.print?.price));
  const minimum = readCount(input?.print?.minimum, MINIMUM);
  if (!minimum) refusals["print.minimum"] = "price_minimum";

  const lots = Array.isArray(input?.cards) ? input.cards : [];
  if (lots.length === 0 || lots.length > LOTS_MAX) refusals.cards = "unknown";
  const cards = [];
  for (const [index, lot] of lots.slice(0, LOTS_MAX).map(readLot).entries()) {
    const isTwice = cards.some(({ quantity }) => quantity === lot.quantity);
    if (!lot.quantity) refusals[`cards.${index}.quantity`] = "price_quantity";
    else if (isTwice) refusals[`cards.${index}.quantity`] = "price_quantity_twice";
    const price = keepAmount(`cards.${index}.price`, lot.price);
    if (lot.quantity && !isTwice) cards.push({ quantity: lot.quantity, price });
  }

  return {
    prices: {
      digital: { price: digital },
      print: { price: print, minimum: minimum ?? UNKNOWN_PRICES.print.minimum },
      cards: cards.length
        ? cards.sort((a, b) => a.quantity - b.quantity)
        : UNKNOWN_PRICES.cards,
    },
    refusals,
  };
}

/** Montant d'une commande, au centime près ; null si le prix n'est pas connu. */
export function orderTotal(quantity, price) {
  return price === null ? null : (quantity * Math.round(price * 100)) / 100;
}

/** Le lot de cartes de visite le moins cher, ou undefined si aucun n'a de prix. */
export function lowestLot(cards) {
  return cards
    .filter(({ price }) => price !== null)
    .reduce((lowest, lot) => (lowest && lowest.price <= lot.price ? lowest : lot), undefined);
}

/**
 * Montant en dollars : « 2,50 $ » / « $2.50 », et « 1 $ » / « $1 » pour un
 * montant rond.
 *
 * @param {number} [decimals]  décimales au plus : 3 pour le prix d'une seule
 *   carte de visite, qui vaut quelques centimes
 */
export function formatUsd(amount, locale = "fr", decimals = 2) {
  return new Intl.NumberFormat(languageTag(locale), {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: decimals,
  }).format(amount);
}
