import { CARD_FIELDS, isEmptyCard } from "@/lib/cards/fields";
import { formatCount } from "@/lib/i18n/config";
import { formatUsd } from "@/lib/pricing/prices";
import { formatDimensions } from "@/lib/print/formats";

/**
 * Demande de cartes de visite, prête à envoyer sur WhatsApp : le modèle, le
 * papier, la quantité, les informations du client et le lien qui rouvre sa
 * carte. Module pur.
 *
 * @param {object} order
 * @param {{ name: string }} order.template
 * @param {object} order.format    format de la carte (lib/print/formats.js)
 * @param {string} order.paper     identifiant du papier
 * @param {number} order.quantity
 * @param {number|null} order.price  prix du lot affiché, null s'il est sur devis
 * @param {object} order.card      informations du client (normalizeCard)
 * @param {boolean} order.logo     un logo est à joindre
 * @param {boolean} order.photo    une photo est à joindre
 * @param {string} order.url       lien vers la carte
 */
export function cardOrderMessage(
  { template, format, paper, quantity, price, card, logo, photo, url },
  { t, locale },
) {
  const o = (key) => t(`business_cards.order.${key}`);
  const attached = logo && photo ? "both_attached" : photo ? "photo_attached" : logo && "logo_attached";

  const details = isEmptyCard(card)
    ? [o("no_details")]
    : CARD_FIELDS.filter(({ key }) => card[key]).map(({ key }) =>
        o("detail")
          .replace("{label}", t(`business_cards.fields.${key}.label`))
          .replace("{value}", () => card[key]),
      );

  return [
    o("intro"),
    "",
    o("model").replace("{name}", template.name).replace("{format}", formatDimensions(format.trim)),
    o("paper").replace("{paper}", t(`stationery.papers.${paper}.name`)),
    o("quantity").replace("{quantity}", formatCount(quantity, locale)),
    price === null
      ? t("common.price_ask")
      : o("price").replace("{price}", formatUsd(price, locale)),
    "",
    ...details,
    ...(attached ? ["", o(attached)] : []),
    "",
    o("link").replace("{url}", url),
  ].join("\n");
}
